const { prisma } = require('../config/database');
const { ROLES, normalizeRole } = require('../constants/roles');
const AppError = require('../utils/AppError');
const { deleteCloudinaryImage, uploadImageBuffer } = require('./upload.service');

const MENU_INCLUDE = {
  restaurant: {
    select: {
      id: true,
      name: true,
      slug: true,
      ownerId: true,
      isOpen: true,
      isActive: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
};

function formatMenuItem(item) {
  return {
    id: item.id,
    restaurantId: item.restaurantId,
    categoryId: item.categoryId,
    name: item.name,
    description: item.description,
    price: Number(item.price),
    stock: item.stock,
    isAvailable: item.isAvailable,
    imageUrl: item.imageUrl,
    imagePublicId: item.imagePublicId,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    ...(item.restaurant ? { restaurant: item.restaurant } : {}),
    ...(item.category ? { category: item.category } : {}),
  };
}

function assertMenuOwnership(restaurant, currentUser) {
  const role = normalizeRole(currentUser.role);
  if (role !== ROLES.ADMIN && restaurant.ownerId !== currentUser.id) {
    throw new AppError(
      'You do not have permission to manage menu items for this restaurant',
      403,
      'FORBIDDEN'
    );
  }
}

function getOrderBy(sort) {
  switch (sort) {
    case 'price_asc':
      return { price: 'asc' };
    case 'price_desc':
      return { price: 'desc' };
    case 'name_asc':
      return { name: 'asc' };
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}

async function listMenuItems({
  page = 1,
  limit = 12,
  search,
  categoryId,
  restaurantId,
  ownerId,
  isAvailable,
  minPrice,
  maxPrice,
  sort = 'newest',
  includeInactiveRestaurants = false,
}) {
  const restaurantFilter = {
    ...(includeInactiveRestaurants ? {} : { isActive: true }),
    ...(ownerId ? { ownerId } : {}),
  };

  const where = {
    ...(Object.keys(restaurantFilter).length > 0 ? { restaurant: restaurantFilter } : {}),
    ...(restaurantId ? { restaurantId } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(typeof isAvailable === 'boolean' ? { isAvailable } : {}),
    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          price: {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { restaurant: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.menuItem.findMany({
      where,
      include: MENU_INCLUDE,
      orderBy: getOrderBy(sort),
      skip,
      take: limit,
    }),
    prisma.menuItem.count({ where }),
  ]);

  return {
    items: items.map(formatMenuItem),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getMenuItemById(id, currentUser = null) {
  const item = await prisma.menuItem.findUnique({
    where: { id },
    include: MENU_INCLUDE,
  });

  if (!item) {
    throw new AppError('Menu item not found', 404, 'MENU_ITEM_NOT_FOUND');
  }

  if (!item.restaurant?.isActive) {
    const role = normalizeRole(currentUser?.role);
    const isAllowed =
      role === ROLES.ADMIN ||
      (currentUser && item.restaurant?.ownerId === currentUser.id);
    if (!isAllowed) {
      throw new AppError('Menu item not found', 404, 'MENU_ITEM_NOT_FOUND');
    }
  }

  return formatMenuItem(item);
}

async function createMenuItem(payload, file, currentUser) {
  const [restaurant, category] = await Promise.all([
    prisma.restaurant.findUnique({ where: { id: payload.restaurantId } }),
    prisma.category.findUnique({ where: { id: payload.categoryId } }),
  ]);

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
  }

  assertMenuOwnership(restaurant, currentUser);

  if (!category || !category.isActive) {
    throw new AppError('Category not found or inactive', 404, 'CATEGORY_NOT_FOUND');
  }

  let imageUrl = payload.imageUrl || null;
  let imagePublicId = payload.imagePublicId || null;
  let uploadedNewPublicId = null;

  if (file) {
    const uploaded = await uploadImageBuffer(file.buffer, {
      folder: `foodorder/menus/${restaurant.id}`,
    });
    imageUrl = uploaded.imageUrl;
    imagePublicId = uploaded.imagePublicId;
    uploadedNewPublicId = uploaded.imagePublicId;
  }

  try {
    const created = await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: category.id,
        name: payload.name,
        description: payload.description || null,
        price: payload.price,
        stock: payload.stock ?? 0,
        isAvailable: payload.isAvailable ?? true,
        imageUrl,
        imagePublicId,
      },
      include: MENU_INCLUDE,
    });

    return formatMenuItem(created);
  } catch (error) {
    if (uploadedNewPublicId) {
      await deleteCloudinaryImage(uploadedNewPublicId);
    }
    throw error;
  }
}

async function updateMenuItem(id, payload, file, currentUser) {
  const existing = await prisma.menuItem.findUnique({
    where: { id },
    include: { restaurant: true },
  });

  if (!existing) {
    throw new AppError('Menu item not found', 404, 'MENU_ITEM_NOT_FOUND');
  }

  assertMenuOwnership(existing.restaurant, currentUser);

  if (payload.categoryId !== undefined) {
    const category = await prisma.category.findUnique({
      where: { id: payload.categoryId },
    });
    if (!category || !category.isActive) {
      throw new AppError('Category not found or inactive', 404, 'CATEGORY_NOT_FOUND');
    }
  }

  const updateData = {};
  if (payload.categoryId !== undefined) updateData.categoryId = payload.categoryId;
  if (payload.name !== undefined) updateData.name = payload.name;
  if (payload.description !== undefined) updateData.description = payload.description;
  if (payload.price !== undefined) updateData.price = payload.price;
  if (payload.stock !== undefined) updateData.stock = payload.stock;
  if (payload.isAvailable !== undefined) updateData.isAvailable = payload.isAvailable;
  if (payload.imageUrl !== undefined) updateData.imageUrl = payload.imageUrl;
  if (payload.imagePublicId !== undefined) updateData.imagePublicId = payload.imagePublicId;

  let uploadedNewPublicId = null;
  if (file) {
    const uploaded = await uploadImageBuffer(file.buffer, {
      folder: `foodorder/menus/${existing.restaurantId}`,
    });
    uploadedNewPublicId = uploaded.imagePublicId;
    updateData.imageUrl = uploaded.imageUrl;
    updateData.imagePublicId = uploaded.imagePublicId;
  }

  let updated;
  try {
    updated = await prisma.menuItem.update({
      where: { id },
      data: updateData,
      include: MENU_INCLUDE,
    });
  } catch (error) {
    if (uploadedNewPublicId) {
      await deleteCloudinaryImage(uploadedNewPublicId);
    }
    throw error;
  }

  if (uploadedNewPublicId && existing.imagePublicId) {
    await deleteCloudinaryImage(existing.imagePublicId);
  }

  return formatMenuItem(updated);
}

async function updateMenuAvailability(id, isAvailable, currentUser) {
  const existing = await prisma.menuItem.findUnique({
    where: { id },
    include: { restaurant: true },
  });

  if (!existing) {
    throw new AppError('Menu item not found', 404, 'MENU_ITEM_NOT_FOUND');
  }

  assertMenuOwnership(existing.restaurant, currentUser);

  const updated = await prisma.menuItem.update({
    where: { id },
    data: { isAvailable },
    include: MENU_INCLUDE,
  });

  return formatMenuItem(updated);
}

async function deleteMenuItem(id, currentUser) {
  const existing = await prisma.menuItem.findUnique({
    where: { id },
    include: { restaurant: true },
  });

  if (!existing) {
    throw new AppError('Menu item not found', 404, 'MENU_ITEM_NOT_FOUND');
  }

  assertMenuOwnership(existing.restaurant, currentUser);

  await prisma.menuItem.delete({ where: { id } });

  if (existing.imagePublicId) {
    await deleteCloudinaryImage(existing.imagePublicId);
  }

  return { deleted: true, menuItemId: id };
}

module.exports = {
  listMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  updateMenuAvailability,
  deleteMenuItem,
};
