const crypto = require('crypto');
const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, disconnectDatabase } = require('../src/config/database');
const { ROLES } = require('../src/constants/roles');
const { signAccessToken } = require('../src/utils/jwt');

function signMidtransNotification(
  { orderId, statusCode, grossAmount },
  serverKey
) {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');
}

describe('Midtrans Sandbox QRIS Payment Integration', () => {
  const unique = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const testServerKey = 'SB-Mid-server-TEST-KEY-12345';
  const originalServerKey = process.env.MIDTRANS_SERVER_KEY;
  const originalFetch = global.fetch;

  const createdUserIds = [];
  const createdCategoryIds = [];
  const createdRestaurantIds = [];
  const createdMenuIds = [];
  const createdOrderIds = [];

  let customerAToken = '';
  let customerBToken = '';
  let order1Id = '';
  let order2Id = '';
  let order3Id = '';

  beforeAll(async () => {
    await prisma.$connect();
    process.env.MIDTRANS_SERVER_KEY = testServerKey;

    const passwordHash = await bcrypt.hash('Password123!', 10);
    const emailA = `qris.custa.${unique}@foodorder.test`;
    const emailB = `qris.custb.${unique}@foodorder.test`;
    const emailOwner = `qris.owner.${unique}@foodorder.test`;

    await prisma.user.createMany({
      data: [
        { name: 'QRIS Cust A', email: emailA, passwordHash, role: ROLES.CUSTOMER },
        { name: 'QRIS Cust B', email: emailB, passwordHash, role: ROLES.CUSTOMER },
        { name: 'QRIS Owner', email: emailOwner, passwordHash, role: ROLES.RESTAURANT_OWNER },
      ],
    });

    const users = await prisma.user.findMany({
      where: { email: { in: [emailA, emailB, emailOwner] } },
    });
    const byEmail = Object.fromEntries(users.map((u) => [u.email, u]));
    const custA = byEmail[emailA];
    const custB = byEmail[emailB];
    const owner = byEmail[emailOwner];

    createdUserIds.push(custA.id, custB.id, owner.id);
    customerAToken = signAccessToken({ sub: custA.id, role: custA.role });
    customerBToken = signAccessToken({ sub: custB.id, role: custB.role });

    const category = await prisma.category.create({
      data: {
        name: `QRIS Cat ${unique}`,
        slug: `qris-cat-${unique}`,
      },
    });
    createdCategoryIds.push(category.id);

    const restaurant = await prisma.restaurant.create({
      data: {
        ownerId: owner.id,
        name: `QRIS Warung ${unique}`,
        slug: `qris-warung-${unique}`,
        address: 'Jl. QRIS No. 1',
        deliveryFee: 5000,
        isOpen: true,
      },
    });
    createdRestaurantIds.push(restaurant.id);

    const menu = await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: category.id,
        name: `QRIS Nasi Goreng ${unique}`,
        price: 35000,
        stock: 50,
        isAvailable: true,
      },
    });
    createdMenuIds.push(menu.id);

    const makeOrder = async (suffix) => {
      const order = await prisma.order.create({
        data: {
          orderNumber: `FO-QR-${unique}-${suffix}`,
          customerId: custA.id,
          restaurantId: restaurant.id,
          status: 'PENDING',
          subtotal: 35000,
          deliveryFee: 5000,
          totalAmount: 40000,
          deliveryAddress: 'Jl. Customer No. 1',
          items: {
            create: [
              {
                menuItemId: menu.id,
                itemName: menu.name,
                unitPrice: 35000,
                quantity: 1,
                subtotal: 35000,
              },
            ],
          },
        },
      });
      createdOrderIds.push(order.id);
      return order.id;
    };

    order1Id = await makeOrder('1');
    order2Id = await makeOrder('2');
    order3Id = await makeOrder('3');
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    if (originalServerKey === undefined) {
      delete process.env.MIDTRANS_SERVER_KEY;
    } else {
      process.env.MIDTRANS_SERVER_KEY = originalServerKey;
    }
    global.fetch = originalFetch;

    await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    await prisma.menuItem.deleteMany({ where: { id: { in: createdMenuIds } } });
    await prisma.restaurant.deleteMany({ where: { id: { in: createdRestaurantIds } } });
    await prisma.category.deleteMany({ where: { id: { in: createdCategoryIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await disconnectDatabase();
  });

  test('prevents another customer from creating QRIS payment for someone else order', async () => {
    const res = await request(app)
      .post('/api/v1/payments/qris')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ orderId: order1Id });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('creates dynamic QRIS transaction using DB amount and keeps order PENDING until verified', async () => {
    let capturedChargeBody = null;
    global.fetch = jest.fn(async (_url, options) => {
      capturedChargeBody = JSON.parse(options.body);
      return {
        ok: true,
        status: 201,
        json: async () => ({
          status_code: '201',
          status_message: 'QRIS transaction is created',
          transaction_id: 'midtrans-tx-001',
          order_id: capturedChargeBody.transaction_details.order_id,
          gross_amount: '40000.00',
          payment_type: 'qris',
          transaction_status: 'pending',
          expiry_time: '2026-12-15 11:30:00',
          actions: [
            {
              name: 'generate-qr-code',
              method: 'GET',
              url: 'https://api.sandbox.midtrans.com/v2/qris/midtrans-tx-001/qr-code',
            },
          ],
        }),
      };
    });

    const res = await request(app)
      .post('/api/v1/payments/qris')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ orderId: order1Id, amount: 1 }); // tampered amount ignored

    expect(res.status).toBe(201);
    expect(res.body.data.method).toBe('MIDTRANS_QRIS');
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.amount).toBe(40000);
    expect(res.body.data.qrCodeUrl).toContain('/qr-code');
    expect(capturedChargeBody.transaction_details.gross_amount).toBe(40000);

    // Order must stay PENDING before webhook confirmation
    const orderInDb = await prisma.order.findUnique({ where: { id: order1Id } });
    expect(orderInDb.status).toBe('PENDING');
  });

  test('rejects webhook with invalid signature or mismatched gross_amount without changing status', async () => {
    const payment = await prisma.payment.findUnique({ where: { orderId: order1Id } });

    const invalidSigRes = await request(app)
      .post('/api/v1/payments/midtrans/notification')
      .send({
        order_id: payment.providerOrderId,
        status_code: '200',
        gross_amount: '40000.00',
        transaction_status: 'settlement',
        signature_key: 'invalid-signature-value',
      });

    expect(invalidSigRes.status).toBe(401);
    expect(invalidSigRes.body.error.code).toBe('INVALID_SIGNATURE');

    const badAmountSig = signMidtransNotification(
      {
        orderId: payment.providerOrderId,
        statusCode: '200',
        grossAmount: '1000.00',
      },
      testServerKey
    );

    const mismatchRes = await request(app)
      .post('/api/v1/payments/midtrans/notification')
      .send({
        order_id: payment.providerOrderId,
        status_code: '200',
        gross_amount: '1000.00',
        transaction_status: 'settlement',
        signature_key: badAmountSig,
      });

    expect(mismatchRes.status).toBe(400);
    expect(mismatchRes.body.error.code).toBe('AMOUNT_MISMATCH');

    const unchangedOrder = await prisma.order.findUnique({ where: { id: order1Id } });
    expect(unchangedOrder.status).toBe('PENDING');
  });

  test('processes valid settlement webhook and handles duplicate notifications idempotently', async () => {
    const payment = await prisma.payment.findUnique({ where: { orderId: order1Id } });
    const sig = signMidtransNotification(
      {
        orderId: payment.providerOrderId,
        statusCode: '200',
        grossAmount: '40000.00',
      },
      testServerKey
    );

    const firstRes = await request(app)
      .post('/api/v1/payments/midtrans/notification')
      .send({
        order_id: payment.providerOrderId,
        status_code: '200',
        gross_amount: '40000.00',
        transaction_status: 'settlement',
        transaction_id: 'midtrans-tx-001',
        signature_key: sig,
      });

    expect(firstRes.status).toBe(200);
    expect(firstRes.body.data.status).toBe('PAID');
    expect(firstRes.body.data.order.status).toBe('CONFIRMED');

    const paidAfterFirst = await prisma.payment.findUnique({
      where: { id: payment.id },
    });

    // Duplicate / repeated webhook
    const secondRes = await request(app)
      .post('/api/v1/payments/midtrans/notification')
      .send({
        order_id: payment.providerOrderId,
        status_code: '200',
        gross_amount: '40000.00',
        transaction_status: 'settlement',
        transaction_id: 'midtrans-tx-001',
        signature_key: sig,
      });

    expect(secondRes.status).toBe(200);
    expect(secondRes.body.message).toMatch(/idempotent/i);

    const paidAfterSecond = await prisma.payment.findUnique({
      where: { id: payment.id },
    });
    expect(paidAfterSecond.paidAt.getTime()).toBe(paidAfterFirst.paidAt.getTime());
  });

  test('handles expired and failed QRIS notifications without confirming the order', async () => {
    global.fetch = jest.fn(async (_url, options) => {
      const body = JSON.parse(options.body);
      return {
        ok: true,
        status: 201,
        json: async () => ({
          status_code: '201',
          transaction_id: `tx-${body.transaction_details.order_id}`,
          order_id: body.transaction_details.order_id,
          gross_amount: '40000.00',
          payment_type: 'qris',
          transaction_status: 'pending',
          actions: [
            {
              name: 'generate-qr-code',
              method: 'GET',
              url: 'https://api.sandbox.midtrans.com/v2/qris/mock/qr-code',
            },
          ],
        }),
      };
    });

    const create2 = await request(app)
      .post('/api/v1/payments/qris')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ orderId: order2Id });
    expect(create2.status).toBe(201);

    const expireSig = signMidtransNotification(
      {
        orderId: create2.body.data.providerOrderId,
        statusCode: '202',
        grossAmount: '40000.00',
      },
      testServerKey
    );

    const expireRes = await request(app)
      .post('/api/v1/payments/midtrans/notification')
      .send({
        order_id: create2.body.data.providerOrderId,
        status_code: '202',
        gross_amount: '40000.00',
        transaction_status: 'expire',
        signature_key: expireSig,
      });

    expect(expireRes.status).toBe(200);
    expect(expireRes.body.data.status).toBe('EXPIRED');
    const order2 = await prisma.order.findUnique({ where: { id: order2Id } });
    expect(order2.status).toBe('PENDING');

    const create3 = await request(app)
      .post('/api/v1/payments/qris')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ orderId: order3Id });
    expect(create3.status).toBe(201);

    const denySig = signMidtransNotification(
      {
        orderId: create3.body.data.providerOrderId,
        statusCode: '202',
        grossAmount: '40000.00',
      },
      testServerKey
    );

    const denyRes = await request(app)
      .post('/api/v1/payments/midtrans/notification')
      .send({
        order_id: create3.body.data.providerOrderId,
        status_code: '202',
        gross_amount: '40000.00',
        transaction_status: 'deny',
        signature_key: denySig,
      });

    expect(denyRes.status).toBe(200);
    expect(denyRes.body.data.status).toBe('FAILED');
    const order3 = await prisma.order.findUnique({ where: { id: order3Id } });
    expect(order3.status).toBe('PENDING');
  });
});
