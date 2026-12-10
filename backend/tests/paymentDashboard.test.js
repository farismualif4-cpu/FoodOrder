const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, disconnectDatabase } = require('../src/config/database');
const { ROLES } = require('../src/constants/roles');
const { signAccessToken } = require('../src/utils/jwt');

describe('Stage 5 Payment Simulation & Dashboards API', () => {
  const unique = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const createdUserIds = [];
  const createdCategoryIds = [];
  const createdRestaurantIds = [];
  const createdMenuIds = [];
  const createdOrderIds = [];

  let customerAToken = '';
  let customerBToken = '';
  let ownerAToken = '';
  let ownerBToken = '';
  let adminToken = '';

  let restaurantAId = '';
  let restaurantBId = '';
  let orderAId = '';
  let orderAFailedId = '';
  let paidPaymentId = '';

  beforeAll(async () => {
    await prisma.$connect();
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const emails = {
      customerA: `s5.custa.${unique}@foodorder.test`,
      customerB: `s5.custb.${unique}@foodorder.test`,
      ownerA: `s5.ownera.${unique}@foodorder.test`,
      ownerB: `s5.ownerb.${unique}@foodorder.test`,
      admin: `s5.admin.${unique}@foodorder.test`,
    };

    await prisma.user.createMany({
      data: [
        { name: 'S5 Customer A', email: emails.customerA, passwordHash, role: ROLES.CUSTOMER },
        { name: 'S5 Customer B', email: emails.customerB, passwordHash, role: ROLES.CUSTOMER },
        { name: 'S5 Owner A', email: emails.ownerA, passwordHash, role: ROLES.RESTAURANT_OWNER },
        { name: 'S5 Owner B', email: `s5.ownerb.${unique}@foodorder.test`, passwordHash, role: ROLES.RESTAURANT_OWNER },
        { name: 'S5 Admin', email: emails.admin, passwordHash, role: ROLES.ADMIN },
      ],
    });

    const users = await prisma.user.findMany({
      where: { email: { in: Object.values(emails) } },
    });
    const byEmail = Object.fromEntries(users.map((u) => [u.email, u]));
    const customerA = byEmail[emails.customerA];
    const customerB = byEmail[emails.customerB];
    const ownerA = byEmail[emails.ownerA];
    const ownerB = byEmail[emails.ownerB];
    const admin = byEmail[emails.admin];

    createdUserIds.push(customerA.id, customerB.id, ownerA.id, ownerB.id, admin.id);

    customerAToken = signAccessToken({ sub: customerA.id, role: customerA.role });
    customerBToken = signAccessToken({ sub: customerB.id, role: customerB.role });
    ownerAToken = signAccessToken({ sub: ownerA.id, role: ownerA.role });
    ownerBToken = signAccessToken({ sub: ownerB.id, role: ownerB.role });
    adminToken = signAccessToken({ sub: admin.id, role: admin.role });

    const category = await prisma.category.create({
      data: {
        name: `S5 Specials ${unique}`,
        slug: `s5-specials-${unique}`,
      },
    });
    createdCategoryIds.push(category.id);

    const slugA = `s5-bistro-a-${unique}`;
    const slugB = `s5-bistro-b-${unique}`;
    await prisma.restaurant.createMany({
      data: [
        {
          ownerId: ownerA.id,
          name: `S5 Bistro A ${unique}`,
          slug: slugA,
          address: 'Jl. Bistro A No. 1',
          deliveryFee: 10000,
          isOpen: true,
        },
        {
          ownerId: ownerB.id,
          name: `S5 Bistro B ${unique}`,
          slug: slugB,
          address: 'Jl. Bistro B No. 2',
          deliveryFee: 10000,
          isOpen: true,
        },
      ],
    });

    const rests = await prisma.restaurant.findMany({
      where: { slug: { in: [slugA, slugB] } },
    });
    const restA = rests.find((r) => r.slug === slugA);
    const restB = rests.find((r) => r.slug === slugB);

    restaurantAId = restA.id;
    restaurantBId = restB.id;
    createdRestaurantIds.push(restaurantAId, restaurantBId);

    const menuAName = `S5 Ayam Bakar ${unique}`;
    const menuBName = `S5 Steak B ${unique}`;
    await prisma.menuItem.createMany({
      data: [
        {
          restaurantId: restaurantAId,
          categoryId: category.id,
          name: menuAName,
          price: 40000,
          stock: 30,
          isAvailable: true,
        },
        {
          restaurantId: restaurantBId,
          categoryId: category.id,
          name: menuBName,
          price: 90000,
          stock: 15,
          isAvailable: true,
        },
      ],
    });

    const menus = await prisma.menuItem.findMany({
      where: { restaurantId: { in: [restaurantAId, restaurantBId] } },
    });
    const menuA = menus.find((m) => m.restaurantId === restaurantAId);
    const menuB = menus.find((m) => m.restaurantId === restaurantBId);
    createdMenuIds.push(menuA.id, menuB.id);

    // Order A1: Customer A at Restaurant A (subtotal 80000 + delivery 10000 = 90000)
    const orderA1 = await prisma.order.create({
      data: {
        orderNumber: `FO-S5-A1-${unique}`,
        customerId: customerA.id,
        restaurantId: restaurantAId,
        status: 'PENDING',
        subtotal: 80000,
        deliveryFee: 10000,
        totalAmount: 90000,
        deliveryAddress: 'Jl. Customer A No. 10',
        items: {
          create: [
            {
              menuItemId: menuA.id,
              itemName: menuA.name,
              unitPrice: 40000,
              quantity: 2,
              subtotal: 80000,
            },
          ],
        },
      },
    });
    createdOrderIds.push(orderA1.id);

    const orderA2 = await prisma.order.create({
      data: {
        orderNumber: `FO-S5-A2-${unique}`,
        customerId: customerA.id,
        restaurantId: restaurantAId,
        status: 'PENDING',
        subtotal: 40000,
        deliveryFee: 10000,
        totalAmount: 50000,
        deliveryAddress: 'Jl. Customer A No. 10',
        items: {
          create: [
            {
              menuItemId: menuA.id,
              itemName: menuA.name,
              unitPrice: 40000,
              quantity: 1,
              subtotal: 40000,
            },
          ],
        },
      },
    });
    createdOrderIds.push(orderA2.id);

    const orderB1 = await prisma.order.create({
      data: {
        orderNumber: `FO-S5-B1-${unique}`,
        customerId: customerB.id,
        restaurantId: restaurantBId,
        status: 'CONFIRMED',
        subtotal: 90000,
        deliveryFee: 10000,
        totalAmount: 100000,
        deliveryAddress: 'Jl. Customer B No. 20',
        items: {
          create: [
            {
              menuItemId: menuB.id,
              itemName: menuB.name,
              unitPrice: 90000,
              quantity: 1,
              subtotal: 90000,
            },
          ],
        },
        payment: {
          create: {
            amount: 100000,
            method: 'SIMULATED_VA',
            status: 'PAID',
            transactionRef: `SIM-B1-${unique}`,
            paidAt: new Date(),
          },
        },
      },
    });
    createdOrderIds.push(orderB1.id);

    orderAId = orderA1.id;
    orderAFailedId = orderA2.id;
  }, 60000);

  afterAll(async () => {
    if (createdRestaurantIds.length > 0 || createdOrderIds.length > 0) {
      await prisma.order.deleteMany({
        where: {
          OR: [
            ...(createdOrderIds.length > 0 ? [{ id: { in: createdOrderIds } }] : []),
            ...(createdRestaurantIds.length > 0
              ? [{ restaurantId: { in: createdRestaurantIds } }]
              : []),
          ],
        },
      });
    }
    if (createdMenuIds.length > 0) {
      await prisma.menuItem.deleteMany({
        where: { id: { in: createdMenuIds } },
      });
    }
    if (createdRestaurantIds.length > 0) {
      await prisma.restaurant.deleteMany({
        where: { id: { in: createdRestaurantIds } },
      });
    }
    if (createdCategoryIds.length > 0) {
      await prisma.category.deleteMany({
        where: { id: { in: createdCategoryIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await disconnectDatabase();
  }, 60000);

  test('Simulated payment failure records FAILED payment and keeps order PENDING', async () => {
    const failRes = await request(app)
      .post('/api/v1/payments/simulate')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderId: orderAFailedId,
        method: 'SIMULATED_CARD',
        outcome: 'FAIL',
      });

    expect(failRes.statusCode).toBe(200);
    expect(failRes.body.data.status).toBe('FAILED');
    expect(failRes.body.data.amount).toBe(50000);
    expect(failRes.body.data.paidAt).toBeNull();
    expect(failRes.body.data.order.status).toBe('PENDING');
  });

  test('CUSTOMER cannot pay or view another customer order payment, and amount cannot be tampered', async () => {
    const crossPay = await request(app)
      .post('/api/v1/payments/simulate')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({
        orderId: orderAId,
        method: 'SIMULATED_EWALLET',
      });
    expect(crossPay.statusCode).toBe(403);
    expect(crossPay.body.error.code).toBe('FORBIDDEN');

    // Customer A pays with tampered amount/status -> backend enforces Order.totalAmount (90000) and transitions order to CONFIRMED
    const payRes = await request(app)
      .post('/api/v1/payments/simulate')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderId: orderAId,
        method: 'SIMULATED_EWALLET',
        outcome: 'SUCCESS',
        amount: 1,
        status: 'REFUNDED',
      });

    expect(payRes.statusCode).toBe(200);
    expect(payRes.body.data.status).toBe('PAID');
    expect(payRes.body.data.amount).toBe(90000);
    expect(payRes.body.data.order.status).toBe('CONFIRMED');
    paidPaymentId = payRes.body.data.id;

    // Duplicate payment rejected
    const dupPay = await request(app)
      .post('/api/v1/payments/simulate')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderId: orderAId,
        method: 'SIMULATED_CARD',
      });
    expect(dupPay.statusCode).toBe(409);
    expect(dupPay.body.error.code).toBe('ALREADY_PAID');

    // Customer B cannot view Customer A's payment detail
    const crossView = await request(app)
      .get(`/api/v1/payments/${paidPaymentId}`)
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(crossView.statusCode).toBe(403);

    // Customer A payment history shows both PAID and FAILED attempts
    const historyRes = await request(app)
      .get('/api/v1/payments/my')
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.body.data.length).toBe(2);
  });

  test('Owner dashboard returns only owned restaurant stats and counts only PAID revenue', async () => {
    const customerBlocked = await request(app)
      .get('/api/v1/dashboard/owner')
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(customerBlocked.statusCode).toBe(403);

    const crossRestBlocked = await request(app)
      .get(`/api/v1/dashboard/owner?restaurantId=${restaurantBId}`)
      .set('Authorization', `Bearer ${ownerAToken}`);
    expect(crossRestBlocked.statusCode).toBe(403);

    const ownerBStats = await request(app)
      .get('/api/v1/dashboard/owner?period=30d')
      .set('Authorization', `Bearer ${ownerBToken}`);
    expect(ownerBStats.statusCode).toBe(200);
    expect(ownerBStats.body.data.summary.totalRevenue).toBe(100000);

    const ownerStats = await request(app)
      .get('/api/v1/dashboard/owner?period=30d')
      .set('Authorization', `Bearer ${ownerAToken}`);
    expect(ownerStats.statusCode).toBe(200);

    const data = ownerStats.body.data;
    // Owner A has 2 orders (1 PAID = 90000, 1 FAILED = 50000 not counted!)
    expect(data.summary.totalOrders).toBe(2);
    expect(data.summary.paidOrdersCount).toBe(1);
    expect(data.summary.totalRevenue).toBe(90000);
    expect(data.ordersByStatus.CONFIRMED).toBe(1);
    expect(data.ordersByStatus.PENDING).toBe(1);
    expect(data.topMenuItems[0]).toEqual(
      expect.objectContaining({
        itemName: `S5 Ayam Bakar ${unique}`,
        totalQuantity: 2,
        totalRevenue: 80000,
      })
    );
    expect(data.salesByDate.length).toBeGreaterThanOrEqual(1);
  });

  test('Admin dashboard enforces ADMIN role and returns global stats excluding failed payments', async () => {
    const ownerBlocked = await request(app)
      .get('/api/v1/dashboard/admin')
      .set('Authorization', `Bearer ${ownerAToken}`);
    expect(ownerBlocked.statusCode).toBe(403);

    const customerBlocked = await request(app)
      .get('/api/v1/dashboard/admin')
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(customerBlocked.statusCode).toBe(403);

    const adminRes = await request(app)
      .get('/api/v1/dashboard/admin?period=30d')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.statusCode).toBe(200);

    const data = adminRes.body.data;
    expect(data.counts.customers).toBeGreaterThanOrEqual(2);
    expect(data.counts.owners).toBeGreaterThanOrEqual(2);
    expect(data.counts.restaurants).toBeGreaterThanOrEqual(2);
    expect(data.counts.totalOrders).toBeGreaterThanOrEqual(3);
    expect(data.counts.successfulTransactions).toBeGreaterThanOrEqual(2);
    // Revenue must include PAID orders (90000 + 100000 = 190000 minimum), never the 50000 FAILED one
    expect(data.revenue.totalRevenue).toBeGreaterThanOrEqual(190000);
    expect(data.paymentsByStatus.FAILED.count).toBeGreaterThanOrEqual(1);
    expect(data.paymentsByStatus.PAID.count).toBeGreaterThanOrEqual(2);
  });
});
