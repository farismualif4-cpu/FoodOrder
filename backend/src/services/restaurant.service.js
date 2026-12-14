const { prisma } = require('../config/database');
const { ROLES, normalizeRole } = require('../constants/roles');
const AppError = require('../utils/AppError');
const { generateUniqueSlug } = require('../utils/slug');

const RESTAURANT_INCLUDE = {
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      menuItems: true,
      reviews: true,
    },
  },
};

function formatRestaurant(restaurant) {
  return {
    id: restaurant.id,
    ownerId: restaurant.ownerId,
    name: restaurant.name,
    slug: restaurant.slug,
    description: restaurant.description,
    address: restaurant.address,
    phone: restaurant.phone,
    imageUrl: restaurant.imageUrl,
    deliveryFee: Number(restaurant.deliveryFee),
    isOpen: restaurant.isOpen,
    isActive: restaurant.isActive,
    createdAt: restaurant.createdAt,
    updatedAt: restaurant.updatedAt,
    ...(restaurant.owner ? { owner: restaurant.owner } : {}),
    ...(restaurant._count
      ? {
          menuCount: restaurant._count.menuItems,
          reviewCount: restaurant._count.reviews,
        }
      : {}),
  };
}

function assertRestaurantAccess(restaurant, currentUser) {
  const role = normalizeRole(currentUser.role);
  if (role !== ROLES.ADMIN && restaurant.ownerId !== currentUser.id) {
    throw new AppError(
      'You do not have permission to manage this restaurant',
      403,
      'FORBIDDEN'
    );
  }
}

async function listRestaurants({ page = 1, limit = 12, search, isOpen, ownerId, includeInactive = false }) {
  const where = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(ownerId ? { ownerId } : {}),
    ...(typeof isOpen === 'boolean' ? { isOpen } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { address: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.restaurant.findMany({
      where,
      include: RESTAURANT_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.restaurant.count({ where }),
  ]);

  return {
    items: items.map(formatRestaurant),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getRestaurantByIdOrSlug(idOrSlug, currentUser = null) {
  const restaurant = await prisma.restaurant.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      ...RESTAURANT_INCLUDE,
      menuItems: {
        where: { isAvailable: true },
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
  }

  if (!restaurant.isActive) {
    const role = normalizeRole(currentUser?.role);
    const isAllowed =
      role === ROLES.ADMIN ||
      (currentUser && restaurant.ownerId === currentUser.id);
    if (!isAllowed) {
      throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
    }
  }

  return {
    ...formatRestaurant(restaurant),
    menuItems: restaurant.menuItems.map((item) => ({
      id: item.id,
      restaurantId: item.restaurantId,
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: Number(item.price),
      stock: item.stock,
      isAvailable: item.isAvailable,
      imageUrl: item.imageUrl,
      category: item.category,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    })),
  };
}

async function createRestaurant(payload, currentUser) {
  const role = normalizeRole(currentUser.role);
  let targetOwnerId = currentUser.id;

  if (role === ROLES.ADMIN && payload.ownerId) {
    const ownerUser = await prisma.user.findUnique({
      where: { id: payload.ownerId },
      select: { id: true, isActive: true },
    });
    if (!ownerUser || !ownerUser.isActive) {
      throw new AppError('Target owner user not found or inactive', 404, 'OWNER_NOT_FOUND');
    }
    targetOwnerId = ownerUser.id;
  }

  const slug = await generateUniqueSlug(payload.name, async (candidate) => {
    const existing = await prisma.restaurant.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    return Boolean(existing);
  });

  const restaurant = await prisma.restaurant.create({
    data: {
      ownerId: targetOwnerId,
      name: payload.name,
      slug,
      description: payload.description || null,
      address: payload.address,
      phone: payload.phone || null,
      deliveryFee: payload.deliveryFee ?? 0,
      isOpen: payload.isOpen ?? true,
      imageUrl: payload.imageUrl || null,
    },
    include: RESTAURANT_INCLUDE,
  });

  return formatRestaurant(restaurant);
}

async function updateRestaurant(id, payload, currentUser) {
  const existing = await prisma.restaurant.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
  }

  assertRestaurantAccess(existing, currentUser);

  const role = normalizeRole(currentUser.role);
  const updateData = {};

  if (payload.name !== undefined) {
    updateData.name = payload.name;
    if (payload.name !== existing.name) {
      updateData.slug = await generateUniqueSlug(payload.name, async (candidate) => {
        const dup = await prisma.restaurant.findFirst({
          where: { slug: candidate, NOT: { id } },
          select: { id: true },
        });
        return Boolean(dup);
      });
    }
  }

  if (payload.description !== undefined) updateData.description = payload.description;
  if (payload.address !== undefined) updateData.address = payload.address;
  if (payload.phone !== undefined) updateData.phone = payload.phone;
  if (payload.deliveryFee !== undefined) updateData.deliveryFee = payload.deliveryFee;
  if (payload.isOpen !== undefined) updateData.isOpen = payload.isOpen;
  if (payload.imageUrl !== undefined) updateData.imageUrl = payload.imageUrl;
  if (payload.isActive !== undefined && role === ROLES.ADMIN) {
    updateData.isActive = payload.isActive;
  }

  const updated = await prisma.restaurant.update({
    where: { id },
    data: updateData,
    include: RESTAURANT_INCLUDE,
  });

  return formatRestaurant(updated);
}

async function deleteRestaurant(id, currentUser) {
  const existing = await prisma.restaurant.findUnique({
    where: { id },
    include: {
      _count: {
        select: { orders: true },
      },
    },
  });

  if (!existing) {
    throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
  }

  assertRestaurantAccess(existing, currentUser);

  if (existing._count.orders > 0) {
    const deactivated = await prisma.restaurant.update({
      where: { id },
      data: { isActive: false, isOpen: false },
      include: RESTAURANT_INCLUDE,
    });
    return {
      deleted: false,
      deactivated: true,
      restaurant: formatRestaurant(deactivated),
    };
  }

  await prisma.restaurant.delete({ where: { id } });
  return {
    deleted: true,
    deactivated: false,
    restaurantId: id,
  };
}

module.exports = {
  listRestaurants,
  getRestaurantByIdOrSlug,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  assertRestaurantAccess,
  formatRestaurant,
};
