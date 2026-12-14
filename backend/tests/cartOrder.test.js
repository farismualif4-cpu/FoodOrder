const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, disconnectDatabase } = require('../src/config/database');
const { ROLES } = require('../src/constants/roles');
const { signAccessToken } = require('../src/utils/jwt');

describe('Stage 4 Shopping Cart & Order Management API', () => {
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

  let categoryId = '';
  let restaurantAId = '';
  let restaurantBId = '';
  let menuA1Id = '';
  let menuA2Id = '';
  let menuUnavailableId = '';
  let menuB1Id = '';

  let customerACartItemId = '';
  let orderAId = '';

  beforeAll(async () => {
    await prisma.$connect();
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const emails = {
      customerA: `s4.custa.${unique}@foodorder.test`,
      customerB: `s4.custb.${unique}@foodorder.test`,
      ownerA: `s4.ownera.${unique}@foodorder.test`,
      ownerB: `s4.ownerb.${unique}@foodorder.test`,
      admin: `s4.admin.${unique}@foodorder.test`,
    };

    await prisma.user.createMany({
      data: [
        { name: 'Stage4 Customer A', email: emails.customerA, passwordHash, role: ROLES.CUSTOMER },
        { name: 'Stage4 Customer B', email: emails.customerB, passwordHash, role: ROLES.CUSTOMER },
        { name: 'Stage4 Owner A', email: emails.ownerA, passwordHash, role: ROLES.RESTAURANT_OWNER },
        { name: 'Stage4 Owner B', email: emails.ownerB, passwordHash, role: ROLES.RESTAURANT_OWNER },
        { name: 'Stage4 Admin', email: emails.admin, passwordHash, role: ROLES.ADMIN },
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
        name: `S4 Mains ${unique}`,
        slug: `s4-mains-${unique}`,
      },
    });
    categoryId = category.id;
    createdCategoryIds.push(categoryId);

    const slugA = `kitchen-a-${unique}`;
    const slugB = `kitchen-b-${unique}`;
    await prisma.restaurant.createMany({
      data: [
        {
          ownerId: ownerA.id,
          name: `Kitchen A ${unique}`,
          slug: slugA,
          address: 'Jl. Kitchen A No. 1',
          deliveryFee: 10000,
          isOpen: true,
        },
        {
          ownerId: ownerB.id,
          name: `Kitchen B ${unique}`,
          slug: slugB,
          address: 'Jl. Kitchen B No. 2',
          deliveryFee: 15000,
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

    await prisma.menuItem.createMany({
      data: [
        {
          restaurantId: restaurantAId,
          categoryId,
          name: 'Original Nasi Uduk',
          price: 25000,
          stock: 10,
          isAvailable: true,
        },
        {
          restaurantId: restaurantAId,
          categoryId,
          name: 'Es Jeruk Segar',
          price: 10000,
          stock: 5,
          isAvailable: true,
        },
        {
          restaurantId: restaurantAId,
          categoryId,
          name: 'Sold Out Special',
          price: 50000,
          stock: 5,
          isAvailable: false,
        },
        {
          restaurantId: restaurantBId,
          categoryId,
          name: 'Burger B',
          price: 40000,
          stock: 8,
          isAvailable: true,
        },
      ],
    });

    const createdMenus = await prisma.menuItem.findMany({
      where: { restaurantId: { in: [restaurantAId, restaurantBId] } },
    });
    menuA1Id = createdMenus.find((m) => m.name === 'Original Nasi Uduk').id;
    menuA2Id = createdMenus.find((m) => m.name === 'Es Jeruk Segar').id;
    menuUnavailableId = createdMenus.find((m) => m.name === 'Sold Out Special').id;
    menuB1Id = createdMenus.find((m) => m.name === 'Burger B').id;
    createdMenuIds.push(menuA1Id, menuA2Id, menuUnavailableId, menuB1Id);
  });

  afterAll(async () => {
    if (createdOrderIds.length > 0) {
      await prisma.order.deleteMany({
        where: { id: { in: createdOrderIds } },
      });
    }
    await prisma.cart.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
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
  });

  test('Cart validates availability, stock, quantity, single-restaurant rule, and isolates users', async () => {
    // Unavailable menu item rejected
    const unavailRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuUnavailableId, quantity: 1 });
    expect(unavailRes.statusCode).toBe(400);
    expect(unavailRes.body.error.code).toBe('MENU_UNAVAILABLE');

    // Quantity exceeding stock rejected
    const overStockRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuA2Id, quantity: 99 });
    expect(overStockRes.statusCode).toBe(400);
    expect(overStockRes.body.error.code).toBe('INSUFFICIENT_STOCK');

    // Invalid quantity (0) rejected by Zod
    const zeroQtyRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuA1Id, quantity: 0 });
    expect(zeroQtyRes.statusCode).toBe(400);
    expect(zeroQtyRes.body.error.code).toBe('VALIDATION_ERROR');

    // Valid add to cart for Customer A
    const addRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuA1Id, quantity: 2 });
    expect(addRes.statusCode).toBe(201);
    expect(addRes.body.data.subtotal).toBe(50000);
    expect(addRes.body.data.deliveryFee).toBe(10000);
    expect(addRes.body.data.totalAmount).toBe(60000);
    customerACartItemId = addRes.body.data.items[0].id;

    // Adding item from different restaurant rejected without replaceCart
    const diffRestRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuB1Id, quantity: 1 });
    expect(diffRestRes.statusCode).toBe(409);
    expect(diffRestRes.body.error.code).toBe('DIFFERENT_RESTAURANT');

    // Customer B cannot update or delete Customer A's cart item
    const crossUpdate = await request(app)
      .patch(`/api/v1/cart/items/${customerACartItemId}`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ quantity: 1 });
    expect(crossUpdate.statusCode).toBe(403);

    const crossDelete = await request(app)
      .delete(`/api/v1/cart/items/${customerACartItemId}`)
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(crossDelete.statusCode).toBe(403);

    // Customer B's own cart remains empty
    const cartB = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(cartB.statusCode).toBe(200);
    expect(cartB.body.data.items).toHaveLength(0);
  });

  test('Failed checkout transaction leaves zero partial stock deductions', async () => {
    // Customer A already has 2x menuA1 (stock=10). Add 3x menuA2 (stock=5).
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuA2Id, quantity: 3 });

    // Simulate concurrent drop in menuA2 stock to 1 before Customer A checks out
    await prisma.menuItem.update({
      where: { id: menuA2Id },
      data: { stock: 1 },
    });

    const failedCheckout = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ deliveryAddress: 'Jl. Gatot Subroto No. 99' });

    expect(failedCheckout.statusCode).toBe(400);
    expect(failedCheckout.body.error.code).toBe('INSUFFICIENT_STOCK');

    // Verify menuA1 stock was NOT partially decremented
    const menuA1After = await prisma.menuItem.findUnique({ where: { id: menuA1Id } });
    expect(menuA1After.stock).toBe(10);

    // Restore menuA2 stock to 5 and adjust cart item quantity to 2 for next test
    await prisma.menuItem.update({
      where: { id: menuA2Id },
      data: { stock: 5 },
    });
    const cartNow = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${customerAToken}`);
    const itemA2 = cartNow.body.data.items.find((i) => i.menuItemId === menuA2Id);
    await request(app)
      .patch(`/api/v1/cart/items/${itemA2.id}`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ quantity: 2 });
  });

  test('Checkout calculates totals on backend, decrements stock once, snapshots OrderItems, and clears cart', async () => {
    // Customer A cart has: 2x Original Nasi Uduk (25000) + 2x Es Jeruk Segar (10000) + deliveryFee (10000)
    // Expected backend calculation: subtotal = 70000, deliveryFee = 10000, totalAmount = 80000
    // Send tampered price/total/status fields to ensure backend ignores them
    const checkoutRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        deliveryAddress: 'Jl. Sudirman Kav 10, Jakarta',
        notes: 'No peanuts please',
        subtotal: 1,
        deliveryFee: 0,
        totalAmount: 1,
        status: 'COMPLETED',
      });

    expect(checkoutRes.statusCode).toBe(201);
    const order = checkoutRes.body.data;
    orderAId = order.id;
    createdOrderIds.push(orderAId);

    expect(order.status).toBe('PENDING');
    expect(order.subtotal).toBe(70000);
    expect(order.deliveryFee).toBe(10000);
    expect(order.totalAmount).toBe(80000);
    expect(order.items).toHaveLength(2);

    // Stock decremented exactly once: menuA1 10 -> 8, menuA2 5 -> 3
    const [m1After, m2After] = await Promise.all([
      prisma.menuItem.findUnique({ where: { id: menuA1Id } }),
      prisma.menuItem.findUnique({ where: { id: menuA2Id } }),
    ]);
    expect(m1After.stock).toBe(8);
    expect(m2After.stock).toBe(3);

    // Cart cleared after checkout
    const cartAfter = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(cartAfter.body.data.items).toHaveLength(0);
    expect(cartAfter.body.data.restaurantId).toBeNull();

    // Update menu item name & price AFTER order -> snapshot in OrderItem must remain unchanged
    await prisma.menuItem.update({
      where: { id: menuA1Id },
      data: { name: 'Renamed Nasi Uduk', price: 99000 },
    });

    const orderDetail = await request(app)
      .get(`/api/v1/orders/${orderAId}`)
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(orderDetail.statusCode).toBe(200);
    const snapItem = orderDetail.body.data.items.find((i) => i.menuItemId === menuA1Id);
    expect(snapItem.itemName).toBe('Original Nasi Uduk');
    expect(snapItem.unitPrice).toBe(25000);
    expect(snapItem.subtotal).toBe(50000);
  });

  test('Order isolation & RBAC: CUSTOMER and OWNER cannot access or mutate others orders', async () => {
    // Customer B cannot view Customer A's order
    const custBView = await request(app)
      .get(`/api/v1/orders/${orderAId}`)
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(custBView.statusCode).toBe(403);

    // Customer B's order list does not include Customer A's order
    const custBList = await request(app)
      .get('/api/v1/orders/my')
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(custBList.statusCode).toBe(200);
    expect(custBList.body.data.some((o) => o.id === orderAId)).toBe(false);

    // Owner B cannot view or update Owner A's restaurant order
    const ownerBView = await request(app)
      .get(`/api/v1/orders/${orderAId}`)
      .set('Authorization', `Bearer ${ownerBToken}`);
    expect(ownerBView.statusCode).toBe(403);

    const ownerBUpdate = await request(app)
      .patch(`/api/v1/orders/${orderAId}/status`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ status: 'CONFIRMED' });
    expect(ownerBUpdate.statusCode).toBe(403);

    // Owner A progresses order status through full lifecycle including ON_DELIVERY alias -> DELIVERING
    for (const nextStatus of ['CONFIRMED', 'PREPARING', 'READY', 'ON_DELIVERY', 'COMPLETED']) {
      const res = await request(app)
        .patch(`/api/v1/orders/${orderAId}/status`)
        .set('Authorization', `Bearer ${ownerAToken}`)
        .send({ status: nextStatus });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe(
        nextStatus === 'ON_DELIVERY' ? 'DELIVERING' : nextStatus
      );
    }

    // Completed order cannot be transitioned further
    const postComplete = await request(app)
      .patch(`/api/v1/orders/${orderAId}/status`)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ status: 'CANCELLED' });
    expect(postComplete.statusCode).toBe(400);
    expect(postComplete.body.error.code).toBe('INVALID_STATUS_TRANSITION');

    // Admin can monitor all orders
    const adminList = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.statusCode).toBe(200);
    expect(adminList.body.data.some((o) => o.id === orderAId)).toBe(true);
  });

  test('Customer cancellation of PENDING order restores stock safely once', async () => {
    // Add 1x menuA2 (current stock=3) to Customer B cart and checkout
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ menuItemId: menuA2Id, quantity: 1 });

    const checkoutB = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ deliveryAddress: 'Jl. Kemang Raya No. 5' });
    expect(checkoutB.statusCode).toBe(201);
    const orderBId = checkoutB.body.data.id;
    createdOrderIds.push(orderBId);

    const midStock = await prisma.menuItem.findUnique({ where: { id: menuA2Id } });
    expect(midStock.stock).toBe(2);

    const cancelRes = await request(app)
      .post(`/api/v1/orders/${orderBId}/cancel`)
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.data.status).toBe('CANCELLED');

    const restoredStock = await prisma.menuItem.findUnique({ where: { id: menuA2Id } });
    expect(restoredStock.stock).toBe(3);

    // Double cancel is blocked
    const secondCancel = await request(app)
      .post(`/api/v1/orders/${orderBId}/cancel`)
      .set('Authorization', `Bearer ${customerBToken}`);
    expect(secondCancel.statusCode).toBe(400);
  });

  test('Failed replaceCart keeps previous cart items intact inside transaction', async () => {
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuA2Id, quantity: 1 });

    // Attempt to replace cart with another restaurant item exceeding its stock (fails)
    const failedReplace = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ menuItemId: menuB1Id, quantity: 99, replaceCart: true });
    expect(failedReplace.statusCode).toBe(400);
    expect(failedReplace.body.error.code).toBe('INSUFFICIENT_STOCK');

    const cartAfter = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(cartAfter.statusCode).toBe(200);
    expect(cartAfter.body.data.items).toHaveLength(1);
    expect(cartAfter.body.data.items[0].menuItemId).toBe(menuA2Id);
  });
});
