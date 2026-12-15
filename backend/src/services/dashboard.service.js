const { prisma } = require('../config/database');
const { ROLES, normalizeRole } = require('../constants/roles');
const AppError = require('../utils/AppError');

const ALL_ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'DELIVERING',
  'COMPLETED',
  'CANCELLED',
];

const ALL_PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED'];

function getStartDateForPeriod(period) {
  if (!period || period === 'all') return null;
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - (days - 1));
  return date;
}

function buildOrderStatusMap(groups) {
  const map = {};
  for (const status of ALL_ORDER_STATUSES) {
    map[status] = 0;
  }
  for (const row of groups) {
    map[row.status] = row._count._all;
  }
  return map;
}

function buildSalesByDate(paidPayments) {
  const dailyMap = new Map();

  for (const payment of paidPayments) {
    const refDate = payment.paidAt || payment.createdAt;
    const dateKey = new Date(refDate).toISOString().slice(0, 10);
    const current = dailyMap.get(dateKey) || {
      date: dateKey,
      revenue: 0,
      transactions: 0,
    };
    current.revenue = Number((current.revenue + Number(payment.amount)).toFixed(2));
    current.transactions += 1;
    dailyMap.set(dateKey, current);
  }

  return Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
}

async function getOwnerDashboardStats(currentUser, { period = '30d', restaurantId }) {
  const role = normalizeRole(currentUser.role);
  const startDate = getStartDateForPeriod(period);

  if (restaurantId && role !== ROLES.ADMIN) {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });
    if (!restaurant) {
      throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
    }
    if (restaurant.ownerId !== currentUser.id) {
      throw new AppError(
        'You do not have permission to view statistics for this restaurant',
        403,
        'FORBIDDEN'
      );
    }
  }

  const restaurants = await prisma.restaurant.findMany({
    where: role === ROLES.ADMIN ? {} : { ownerId: currentUser.id },
    select: {
      id: true,
      name: true,
      isOpen: true,
      isActive: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const restaurantFilter = {
    ...(role === ROLES.ADMIN ? {} : { ownerId: currentUser.id }),
  };

  const orderWhere = {
    ...(restaurantId ? { restaurantId } : { restaurant: restaurantFilter }),
    ...(startDate ? { createdAt: { gte: startDate } } : {}),
  };

  const paidPaymentWhere = {
    status: 'PAID',
    order: {
      ...orderWhere,
      status: { not: 'CANCELLED' },
    },
  };

  const orderGroups = await prisma.order.groupBy({
    by: ['status'],
    where: orderWhere,
    _count: { _all: true },
  });

  const paidPayments = await prisma.payment.findMany({
    where: paidPaymentWhere,
    select: {
      amount: true,
      paidAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const topItemsGroups = await prisma.orderItem.groupBy({
    by: ['itemName', 'menuItemId'],
    where: {
      order: {
        ...orderWhere,
        status: { not: 'CANCELLED' },
        payment: {
          is: { status: 'PAID' },
        },
      },
    },
    _sum: {
      quantity: true,
      subtotal: true,
    },
    orderBy: {
      _sum: {
        quantity: 'desc',
      },
    },
    take: 5,
  });

  const ordersByStatus = buildOrderStatusMap(orderGroups);
  const totalOrders = Object.values(ordersByStatus).reduce((sum, n) => sum + n, 0);
  const paidOrdersCount = paidPayments.length;
  const totalRevenue = Number(
    paidPayments.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2)
  );

  return {
    period,
    restaurants,
    summary: {
      totalRestaurants: restaurants.length,
      totalOrders,
      paidOrdersCount,
      totalRevenue,
    },
    ordersByStatus,
    salesByDate: buildSalesByDate(paidPayments),
    topMenuItems: topItemsGroups.map((item) => ({
      menuItemId: item.menuItemId,
      itemName: item.itemName,
      totalQuantity: item._sum.quantity || 0,
      totalRevenue: Number(item._sum.subtotal || 0),
    })),
  };
}

async function getAdminDashboardStats({ period = '30d' }) {
  const startDate = getStartDateForPeriod(period);

  const orderWhere = {
    ...(startDate ? { createdAt: { gte: startDate } } : {}),
  };

  const paymentWhere = {
    ...(startDate ? { createdAt: { gte: startDate } } : {}),
  };

  const paidPaymentWhere = {
    ...paymentWhere,
    status: 'PAID',
    order: {
      status: { not: 'CANCELLED' },
    },
  };

  const userRoleGroups = await prisma.user.groupBy({
    by: ['role'],
    _count: { _all: true },
  });
  const totalRestaurants = await prisma.restaurant.count({ where: { isActive: true } });
  const orderGroups = await prisma.order.groupBy({
    by: ['status'],
    where: orderWhere,
    _count: { _all: true },
  });
  const paymentGroups = await prisma.payment.groupBy({
    by: ['status'],
    where: paymentWhere,
    _count: { _all: true },
    _sum: { amount: true },
  });
  const paidPayments = await prisma.payment.findMany({
    where: paidPaymentWhere,
    select: {
      amount: true,
      paidAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const roleCounts = {
    CUSTOMER: 0,
    RESTAURANT_OWNER: 0,
    ADMIN: 0,
  };
  for (const row of userRoleGroups) {
    roleCounts[row.role] = row._count._all;
  }

  const ordersByStatus = buildOrderStatusMap(orderGroups);
  const totalOrders = Object.values(ordersByStatus).reduce((sum, n) => sum + n, 0);

  const paymentsByStatus = {};
  for (const status of ALL_PAYMENT_STATUSES) {
    paymentsByStatus[status] = { count: 0, amount: 0 };
  }
  for (const row of paymentGroups) {
    paymentsByStatus[row.status] = {
      count: row._count._all,
      amount: Number(row._sum.amount || 0),
    };
  }

  const successfulTransactions = paidPayments.length;
  const totalRevenue = Number(
    paidPayments.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2)
  );
  const averageOrderValue =
    successfulTransactions > 0
      ? Number((totalRevenue / successfulTransactions).toFixed(2))
      : 0;

  return {
    period,
    counts: {
      customers: roleCounts.CUSTOMER,
      owners: roleCounts.RESTAURANT_OWNER,
      admins: roleCounts.ADMIN,
      restaurants: totalRestaurants,
      totalOrders,
      successfulTransactions,
    },
    revenue: {
      totalRevenue,
      averageOrderValue,
    },
    ordersByStatus,
    paymentsByStatus,
    salesByDate: buildSalesByDate(paidPayments),
  };
}

module.exports = {
  getOwnerDashboardStats,
  getAdminDashboardStats,
};
