const { prisma } = require('../config/database');
const AppError = require('../utils/AppError');
const { generateUniqueSlug } = require('../utils/slug');

async function listCategories({ page = 1, limit = 50, search, includeInactive = false }) {
  const where = {
    ...(includeInactive ? {} : { isActive: true }),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.category.findMany({
      where,
      include: {
        _count: {
          select: { menuItems: true },
        },
      },
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    }),
    prisma.category.count({ where }),
  ]);

  return {
    items: items.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      imageUrl: cat.imageUrl,
      isActive: cat.isActive,
      menuCount: cat._count.menuItems,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getCategoryById(id) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: { select: { menuItems: true } },
    },
  });

  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl,
    isActive: category.isActive,
    menuCount: category._count.menuItems,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

async function createCategory(payload) {
  const duplicate = await prisma.category.findFirst({
    where: {
      name: { equals: payload.name, mode: 'insensitive' },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError('Category name already exists', 409, 'CATEGORY_ALREADY_EXISTS');
  }

  const slug = await generateUniqueSlug(payload.name, async (candidate) => {
    const existing = await prisma.category.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    return Boolean(existing);
  });

  const category = await prisma.category.create({
    data: {
      name: payload.name,
      slug,
      description: payload.description || null,
      imageUrl: payload.imageUrl || null,
      isActive: payload.isActive ?? true,
    },
  });

  return category;
}

async function updateCategory(id, payload) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  const updateData = {};

  if (payload.name !== undefined) {
    const duplicate = await prisma.category.findFirst({
      where: {
        name: { equals: payload.name, mode: 'insensitive' },
        NOT: { id },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new AppError('Category name already exists', 409, 'CATEGORY_ALREADY_EXISTS');
    }

    updateData.name = payload.name;
    if (payload.name !== existing.name) {
      updateData.slug = await generateUniqueSlug(payload.name, async (candidate) => {
        const dup = await prisma.category.findFirst({
          where: { slug: candidate, NOT: { id } },
          select: { id: true },
        });
        return Boolean(dup);
      });
    }
  }

  if (payload.description !== undefined) updateData.description = payload.description;
  if (payload.imageUrl !== undefined) updateData.imageUrl = payload.imageUrl;
  if (payload.isActive !== undefined) updateData.isActive = payload.isActive;

  return prisma.category.update({
    where: { id },
    data: updateData,
  });
}

async function deleteCategory(id) {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: { select: { menuItems: true } },
    },
  });

  if (!existing) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  if (existing._count.menuItems > 0) {
    throw new AppError(
      'Cannot delete category while menu items are assigned to it',
      409,
      'CATEGORY_IN_USE'
    );
  }

  await prisma.category.delete({ where: { id } });
  return { deleted: true, categoryId: id };
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
