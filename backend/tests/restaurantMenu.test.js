const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, disconnectDatabase } = require('../src/config/database');
const { ROLES } = require('../src/constants/roles');
const { signAccessToken } = require('../src/utils/jwt');
const uploadService = require('../src/services/upload.service');

describe('Stage 3 Restaurant, Category & Menu Management API', () => {
  const unique = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const createdUserIds = [];
  const createdCategoryIds = [];
  const createdRestaurantIds = [];
  const createdMenuIds = [];

  let customerToken = '';
  let ownerAToken = '';
  let ownerBToken = '';
  let adminToken = '';

  let categoryRiceId = '';
  let categoryDrinkId = '';
  let restaurantAId = '';
  let menuItemId = '';

  beforeAll(async () => {
    await prisma.$connect();
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const emails = {
      customer: `s3.cust.${unique}@foodorder.test`,
      ownerA: `s3.ownera.${unique}@foodorder.test`,
      ownerB: `s3.ownerb.${unique}@foodorder.test`,
      admin: `s3.admin.${unique}@foodorder.test`,
    };

    await prisma.user.createMany({
      data: [
        { name: 'Stage3 Customer', email: emails.customer, passwordHash, role: ROLES.CUSTOMER },
        { name: 'Stage3 Owner A', email: emails.ownerA, passwordHash, role: ROLES.RESTAURANT_OWNER },
        { name: 'Stage3 Owner B', email: emails.ownerB, passwordHash, role: ROLES.RESTAURANT_OWNER },
        { name: 'Stage3 Admin', email: emails.admin, passwordHash, role: ROLES.ADMIN },
      ],
    });

    const users = await prisma.user.findMany({
      where: { email: { in: Object.values(emails) } },
    });
    const byEmail = Object.fromEntries(users.map((u) => [u.email, u]));
    const customer = byEmail[emails.customer];
    const ownerA = byEmail[emails.ownerA];
    const ownerB = byEmail[emails.ownerB];
    const admin = byEmail[emails.admin];

    createdUserIds.push(customer.id, ownerA.id, ownerB.id, admin.id);

    customerToken = signAccessToken({ sub: customer.id, role: customer.role });
    ownerAToken = signAccessToken({ sub: ownerA.id, role: ownerA.role });
    ownerBToken = signAccessToken({ sub: ownerB.id, role: ownerB.role });
    adminToken = signAccessToken({ sub: admin.id, role: admin.role });
  });

  afterAll(async () => {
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

  test('Category CRUD: ADMIN can create/update/delete, CUSTOMER and OWNER are forbidden', async () => {
    const customerAttempt = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: `Blocked Cat ${unique}` });
    expect(customerAttempt.statusCode).toBe(403);

    const ownerAttempt = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ name: `Owner Cat ${unique}` });
    expect(ownerAttempt.statusCode).toBe(403);

    const riceRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Rice Dishes ${unique}`,
        description: 'Warm rice specials',
      });
    expect(riceRes.statusCode).toBe(201);
    categoryRiceId = riceRes.body.data.id;
    createdCategoryIds.push(categoryRiceId);

    const drinkRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Drinks ${unique}`,
        description: 'Cold & hot beverages',
      });
    expect(drinkRes.statusCode).toBe(201);
    categoryDrinkId = drinkRes.body.data.id;
    createdCategoryIds.push(categoryDrinkId);

    const updateRes = await request(app)
      .put(`/api/v1/categories/${categoryRiceId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated rice specials' });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.description).toBe('Updated rice specials');

    const tempCat = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Temp Cat ${unique}` });
    const tempId = tempCat.body.data.id;

    const deleteRes = await request(app)
      .delete(`/api/v1/categories/${tempId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.statusCode).toBe(200);

    const listRes = await request(app).get('/api/v1/categories');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.some((c) => c.id === categoryRiceId)).toBe(true);
  });

  test('Restaurant CRUD & ownership enforcement', async () => {
    const custCreate = await request(app)
      .post('/api/v1/restaurants')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Blocked Kitchen',
        address: 'Jl. Blocked No. 1',
      });
    expect(custCreate.statusCode).toBe(403);

    const createRes = await request(app)
      .post('/api/v1/restaurants')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        name: `Warung Nusantara ${unique}`,
        description: 'Authentic Indonesian comfort food',
        address: 'Jl. Sudirman No. 45, Jakarta',
        phone: '0812999888',
        deliveryFee: 10000,
      });
    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.data.deliveryFee).toBe(10000);
    restaurantAId = createRes.body.data.id;
    createdRestaurantIds.push(restaurantAId);

    // Owner B cannot update Owner A's restaurant
    const ownerBUpdate = await request(app)
      .put(`/api/v1/restaurants/${restaurantAId}`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ name: 'Hijacked Restaurant' });
    expect(ownerBUpdate.statusCode).toBe(403);
    expect(ownerBUpdate.body.error.code).toBe('FORBIDDEN');

    // Owner A can update their own restaurant
    const ownerAUpdate = await request(app)
      .put(`/api/v1/restaurants/${restaurantAId}`)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ deliveryFee: 12000, isOpen: true });
    expect(ownerAUpdate.statusCode).toBe(200);
    expect(ownerAUpdate.body.data.deliveryFee).toBe(12000);

    // Admin can update permitted fields
    const adminUpdate = await request(app)
      .put(`/api/v1/restaurants/${restaurantAId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Verified by Admin' });
    expect(adminUpdate.statusCode).toBe(200);
    expect(adminUpdate.body.data.description).toBe('Verified by Admin');

    // Public list & detail work
    const listRes = await request(app).get(
      `/api/v1/restaurants?search=${encodeURIComponent(unique)}&page=1&limit=5`
    );
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.meta).toEqual(
      expect.objectContaining({ page: 1, limit: 5, total: 1 })
    );

    const detailRes = await request(app).get(`/api/v1/restaurants/${restaurantAId}`);
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body.data.id).toBe(restaurantAId);
  });

  test('MenuItem CRUD, price/stock validation, ownership, and RBAC', async () => {
    // Reject negative/zero price & negative stock
    const invalidPrice = await request(app)
      .post('/api/v1/menus')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        restaurantId: restaurantAId,
        categoryId: categoryRiceId,
        name: 'Invalid Price Dish',
        price: 0,
        stock: -5,
      });
    expect(invalidPrice.statusCode).toBe(400);
    expect(invalidPrice.body.error.code).toBe('VALIDATION_ERROR');

    // CUSTOMER cannot create menu item
    const custCreate = await request(app)
      .post('/api/v1/menus')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        restaurantId: restaurantAId,
        categoryId: categoryRiceId,
        name: 'Customer Dish',
        price: 25000,
        stock: 10,
      });
    expect(custCreate.statusCode).toBe(403);

    // OWNER B cannot create menu item in OWNER A's restaurant
    const ownerBCreate = await request(app)
      .post('/api/v1/menus')
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({
        restaurantId: restaurantAId,
        categoryId: categoryRiceId,
        name: 'Unauthorized Dish',
        price: 25000,
        stock: 10,
      });
    expect(ownerBCreate.statusCode).toBe(403);

    // OWNER A creates two menu items
    const item1Res = await request(app)
      .post('/api/v1/menus')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        restaurantId: restaurantAId,
        categoryId: categoryRiceId,
        name: `Nasi Goreng Spesial ${unique}`,
        description: 'Smoky fried rice with egg and satay',
        price: 35000,
        stock: 25,
        isAvailable: true,
      });
    expect(item1Res.statusCode).toBe(201);
    expect(item1Res.body.data.price).toBe(35000);
    expect(item1Res.body.data.stock).toBe(25);
    menuItemId = item1Res.body.data.id;
    createdMenuIds.push(menuItemId);

    const item2Res = await request(app)
      .post('/api/v1/menus')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({
        restaurantId: restaurantAId,
        categoryId: categoryDrinkId,
        name: `Es Teh Manis ${unique}`,
        description: 'Fresh iced sweet tea',
        price: 8000,
        stock: 50,
        isAvailable: true,
      });
    expect(item2Res.statusCode).toBe(201);
    createdMenuIds.push(item2Res.body.data.id);

    // OWNER B cannot update OWNER A's menu item
    const ownerBUpdate = await request(app)
      .put(`/api/v1/menus/${menuItemId}`)
      .set('Authorization', `Bearer ${ownerBToken}`)
      .send({ price: 1000 });
    expect(ownerBUpdate.statusCode).toBe(403);

    // OWNER A updates menu item & availability
    const ownerAUpdate = await request(app)
      .put(`/api/v1/menus/${menuItemId}`)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ price: 38000, stock: 20 });
    expect(ownerAUpdate.statusCode).toBe(200);
    expect(ownerAUpdate.body.data.price).toBe(38000);

    const availRes = await request(app)
      .patch(`/api/v1/menus/${menuItemId}/availability`)
      .set('Authorization', `Bearer ${ownerAToken}`)
      .send({ isAvailable: false });
    expect(availRes.statusCode).toBe(200);
    expect(availRes.body.data.isAvailable).toBe(false);

    // Search, category filter, and pagination
    const searchRes = await request(app).get(
      `/api/v1/menus?search=${encodeURIComponent('Nasi Goreng')}&categoryId=${categoryRiceId}&page=1&limit=1`
    );
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].id).toBe(menuItemId);
    expect(searchRes.body.meta).toEqual(
      expect.objectContaining({ page: 1, limit: 1 })
    );

    const paginatedDrinks = await request(app).get(
      `/api/v1/menus?restaurantId=${restaurantAId}&page=2&limit=1&sort=price_asc`
    );
    expect(paginatedDrinks.statusCode).toBe(200);
    expect(paginatedDrinks.body.data).toHaveLength(1);
    expect(paginatedDrinks.body.meta.total).toBe(2);
    expect(paginatedDrinks.body.meta.totalPages).toBe(2);
  });

  test('Menu image upload validates file type and uploads via Cloudinary service', async () => {
    const invalidType = await request(app)
      .post('/api/v1/menus/upload-image')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .attach('image', Buffer.from('not an image'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });
    expect(invalidType.statusCode).toBe(400);
    expect(invalidType.body.error.code).toBe('INVALID_FILE_TYPE');

    const uploadSpy = jest
      .spyOn(uploadService, 'uploadImageBuffer')
      .mockResolvedValue({
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/foodorder/nasi.png',
        imagePublicId: 'foodorder/nasi',
      });

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const validUpload = await request(app)
      .post('/api/v1/menus/upload-image')
      .set('Authorization', `Bearer ${ownerAToken}`)
      .attach('image', validPng, {
        filename: 'nasi.png',
        contentType: 'image/png',
      });

    expect(validUpload.statusCode).toBe(201);
    expect(validUpload.body.data).toEqual({
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/foodorder/nasi.png',
      imagePublicId: 'foodorder/nasi',
    });

    uploadSpy.mockRestore();
  });

  test('Public endpoints hide deactivated restaurants, menus, and inactive categories', async () => {
    const inactiveCat = await prisma.category.create({
      data: {
        name: `Hidden Cat ${unique}`,
        slug: `hidden-cat-${unique}`,
        isActive: false,
      },
    });
    createdCategoryIds.push(inactiveCat.id);

    const publicCats = await request(app).get('/api/v1/categories?includeInactive=true');
    expect(publicCats.statusCode).toBe(200);
    expect(publicCats.body.data.some((c) => c.id === inactiveCat.id)).toBe(false);

    const adminCats = await request(app)
      .get('/api/v1/categories?includeInactive=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminCats.statusCode).toBe(200);
    expect(adminCats.body.data.some((c) => c.id === inactiveCat.id)).toBe(true);

    // Deactivate restaurant temporarily and verify public 404 vs admin 200
    await prisma.restaurant.update({
      where: { id: restaurantAId },
      data: { isActive: false },
    });

    const publicRest = await request(app).get(`/api/v1/restaurants/${restaurantAId}`);
    expect(publicRest.statusCode).toBe(404);

    const publicMenu = await request(app).get(`/api/v1/menus/${menuItemId}`);
    expect(publicMenu.statusCode).toBe(404);

    const adminRest = await request(app)
      .get(`/api/v1/restaurants/${restaurantAId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRest.statusCode).toBe(200);

    await prisma.restaurant.update({
      where: { id: restaurantAId },
      data: { isActive: true },
    });
  });

  test('Delete menu item and restaurant cleanup with ownership', async () => {
    const ownerBDelete = await request(app)
      .delete(`/api/v1/menus/${menuItemId}`)
      .set('Authorization', `Bearer ${ownerBToken}`);
    expect(ownerBDelete.statusCode).toBe(403);

    const ownerADeleteMenu = await request(app)
      .delete(`/api/v1/menus/${menuItemId}`)
      .set('Authorization', `Bearer ${ownerAToken}`);
    expect(ownerADeleteMenu.statusCode).toBe(200);

    // Delete remaining item then delete restaurant
    const remainingId = createdMenuIds.find((id) => id !== menuItemId);
    if (remainingId) {
      await request(app)
        .delete(`/api/v1/menus/${remainingId}`)
        .set('Authorization', `Bearer ${ownerAToken}`);
    }

    const ownerADeleteRest = await request(app)
      .delete(`/api/v1/restaurants/${restaurantAId}`)
      .set('Authorization', `Bearer ${ownerAToken}`);
    expect(ownerADeleteRest.statusCode).toBe(200);
    expect(ownerADeleteRest.body.data.deleted).toBe(true);
  });
});
