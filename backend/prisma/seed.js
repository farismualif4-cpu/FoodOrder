const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { PrismaClient, UserRole } = require('@prisma/client');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

const DEFAULT_SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Password123!';
const SALT_ROUNDS = 10;

async function main() {
  const passwordHash = await bcrypt.hash(DEFAULT_SEED_PASSWORD, SALT_ROUNDS);

  const seedUsers = [
    {
      name: 'FoodOrder Admin',
      email: 'admin@foodorder.com',
      role: UserRole.ADMIN,
      phone: '081100000001',
      address: 'FoodOrder HQ, Jakarta',
    },
    {
      name: 'Warung Nusantara Owner',
      email: 'owner@foodorder.com',
      role: UserRole.RESTAURANT_OWNER,
      phone: '081200000002',
      address: 'Jl. Sudirman No. 45, Jakarta',
    },
    {
      name: 'Sari Customer',
      email: 'customer@foodorder.com',
      role: UserRole.CUSTOMER,
      phone: '081300000003',
      address: 'Jl. Thamrin No. 12, Jakarta',
    },
  ];

  const usersByRole = {};
  for (const account of seedUsers) {
    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: {
        name: account.name,
        role: account.role,
        phone: account.phone,
        address: account.address,
        isActive: true,
      },
      create: {
        ...account,
        passwordHash,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
    usersByRole[user.role] = user;
  }

  const starterCategories = [
    {
      name: 'Rice & Mains',
      slug: 'rice-and-mains',
      description: 'Hearty Indonesian rice dishes and main courses',
    },
    {
      name: 'Beverages',
      slug: 'beverages',
      description: 'Refreshing cold and hot drinks',
    },
    {
      name: 'Snacks',
      slug: 'snacks',
      description: 'Crispy sides and traditional light bites',
    },
  ];

  const categoriesBySlug = {};
  for (const cat of starterCategories) {
    const savedCat = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        isActive: true,
      },
      create: {
        ...cat,
        isActive: true,
      },
    });
    categoriesBySlug[savedCat.slug] = savedCat;
  }

  const owner = usersByRole[UserRole.RESTAURANT_OWNER];
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: 'warung-nusantara' },
    update: {
      ownerId: owner.id,
      isActive: true,
      isOpen: true,
    },
    create: {
      ownerId: owner.id,
      name: 'Warung Nusantara',
      slug: 'warung-nusantara',
      description: 'Authentic Indonesian comfort food freshly cooked to order.',
      address: 'Jl. Sudirman No. 45, Jakarta',
      phone: '081200000002',
      deliveryFee: 10000,
      isOpen: true,
      isActive: true,
    },
  });

  const starterMenus = [
    {
      name: 'Nasi Goreng Spesial',
      description: 'Smoky fried rice with chicken satay, sunny-side egg, and crackers',
      price: 35000,
      stock: 25,
      categoryId: categoriesBySlug['rice-and-mains'].id,
    },
    {
      name: 'Ayam Bakar Madu',
      description: 'Honey-glazed charcoal grilled chicken with sambal and steamed rice',
      price: 42000,
      stock: 20,
      categoryId: categoriesBySlug['rice-and-mains'].id,
    },
    {
      name: 'Es Teh Manis',
      description: 'Freshly brewed jasmine iced sweet tea',
      price: 8000,
      stock: 50,
      categoryId: categoriesBySlug.beverages.id,
    },
  ];

  for (const item of starterMenus) {
    const existingItem = await prisma.menuItem.findFirst({
      where: {
        restaurantId: restaurant.id,
        name: item.name,
      },
      select: { id: true },
    });

    if (!existingItem) {
      await prisma.menuItem.create({
        data: {
          restaurantId: restaurant.id,
          categoryId: item.categoryId,
          name: item.name,
          description: item.description,
          price: item.price,
          stock: item.stock,
          isAvailable: true,
        },
      });
    }
  }

  console.log('Seed completed successfully for all 3 roles:');
  console.table(Object.values(usersByRole));
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
