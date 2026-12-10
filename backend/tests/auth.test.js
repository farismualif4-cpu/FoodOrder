const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, disconnectDatabase } = require('../src/config/database');
const { ROLES } = require('../src/constants/roles');
const { signAccessToken } = require('../src/utils/jwt');

describe('Stage 2 Authentication & Authorization API', () => {
  const createdUserIds = [];
  const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const customerEmail = `customer.${uniqueSuffix}@foodorder.test`;
  const escalationEmail = `escalate.${uniqueSuffix}@foodorder.test`;
  const ownerEmail = `owner.${uniqueSuffix}@foodorder.test`;
  const adminEmail = `admin.${uniqueSuffix}@foodorder.test`;
  const validPassword = 'Password123!';

  let customerToken = '';

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: {
          id: { in: createdUserIds },
        },
      });
    }
    await disconnectDatabase();
  });

  test('POST /api/v1/auth/register creates CUSTOMER user and hides passwordHash', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Customer',
      email: customerEmail,
      password: validPassword,
      phone: '081234567890',
      address: 'Jl. Merdeka No. 1',
    });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: 'Test Customer',
        email: customerEmail.toLowerCase(),
        role: ROLES.CUSTOMER,
      })
    );
    expect(response.body.data.user.passwordHash).toBeUndefined();

    createdUserIds.push(response.body.data.user.id);

    const dbUser = await prisma.user.findUnique({
      where: { id: response.body.data.user.id },
    });
    expect(dbUser.passwordHash).not.toBe(validPassword);
    expect(await bcrypt.compare(validPassword, dbUser.passwordHash)).toBe(true);
  });

  test('POST /api/v1/auth/register prevents privilege escalation via role field', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Escalation Attempt',
      email: escalationEmail,
      password: validPassword,
      role: 'ADMIN',
    });

    expect(response.statusCode).toBe(201);
    expect(response.body.data.user.role).toBe(ROLES.CUSTOMER);
    expect(response.body.data.user.passwordHash).toBeUndefined();

    createdUserIds.push(response.body.data.user.id);
  });

  test('POST /api/v1/auth/register rejects duplicate email', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate User',
      email: customerEmail.toUpperCase(),
      password: validPassword,
    });

    expect(response.statusCode).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  test('POST /api/v1/auth/register validates input with Zod', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('POST /api/v1/auth/login rejects wrong password', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
      email: customerEmail,
      password: 'WrongPassword999',
    });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('POST /api/v1/auth/login succeeds with valid credentials and hides passwordHash', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
      email: customerEmail,
      password: validPassword,
    });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user.email).toBe(customerEmail.toLowerCase());
    expect(response.body.data.user.passwordHash).toBeUndefined();

    customerToken = response.body.data.token;
  });

  test('GET /api/v1/auth/me requires authentication and rejects invalid tokens', async () => {
    const unauthenticated = await request(app).get('/api/v1/auth/me');
    expect(unauthenticated.statusCode).toBe(401);
    expect(unauthenticated.body.error.code).toBe('UNAUTHORIZED');

    const invalidToken = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidToken.statusCode).toBe(401);
    expect(invalidToken.body.error.code).toBe('INVALID_TOKEN');

    const authenticated = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(authenticated.statusCode).toBe(200);
    expect(authenticated.body.data.user.email).toBe(customerEmail.toLowerCase());
    expect(authenticated.body.data.user.passwordHash).toBeUndefined();
  });

  test('RBAC: CUSTOMER cannot access ADMIN or OWNER endpoints, while OWNER/ADMIN succeed on permitted routes', async () => {
    const passwordHash = await bcrypt.hash(validPassword, 10);

    const ownerUser = await prisma.user.create({
      data: {
        name: 'Test Owner',
        email: ownerEmail,
        passwordHash,
        role: ROLES.RESTAURANT_OWNER,
      },
    });
    createdUserIds.push(ownerUser.id);

    const adminUser = await prisma.user.create({
      data: {
        name: 'Test Admin',
        email: adminEmail,
        passwordHash,
        role: ROLES.ADMIN,
      },
    });
    createdUserIds.push(adminUser.id);

    const ownerToken = signAccessToken({ sub: ownerUser.id, role: ownerUser.role });
    const adminToken = signAccessToken({ sub: adminUser.id, role: adminUser.role });

    const customerToAdmin = await request(app)
      .get('/api/v1/auth/admin-check')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(customerToAdmin.statusCode).toBe(403);
    expect(customerToAdmin.body.error.code).toBe('FORBIDDEN');

    const customerToOwner = await request(app)
      .get('/api/v1/auth/owner-check')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(customerToOwner.statusCode).toBe(403);

    const ownerToAdmin = await request(app)
      .get('/api/v1/auth/admin-check')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerToAdmin.statusCode).toBe(403);

    const ownerToOwner = await request(app)
      .get('/api/v1/auth/owner-check')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerToOwner.statusCode).toBe(200);

    const adminToAdmin = await request(app)
      .get('/api/v1/auth/admin-check')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminToAdmin.statusCode).toBe(200);
    expect(adminToAdmin.body.data.role).toBe(ROLES.ADMIN);
  });

  test('POST /api/v1/auth/logout succeeds when authenticated', async () => {
    const unauthenticated = await request(app).post('/api/v1/auth/logout');
    expect(unauthenticated.statusCode).toBe(401);

    const authenticated = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(authenticated.statusCode).toBe(200);
    expect(authenticated.body.success).toBe(true);
  });
});
