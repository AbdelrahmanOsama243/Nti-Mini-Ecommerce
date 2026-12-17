require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const {
  UserRepo,
  MainCategoryRepo,
  SubCategoryRepo,
  ProductRepo,
  ReviewRepo,
  OrderRepo,
  CartRepo,
  AddressRepo,
  PhoneNumberRepo,
} = require('./Repos');
const fs = require('fs');
const path = require('path');

/**
 * Comprehensive seed script for ALL entity types.
 * Safe to run multiple times - idempotent operations.
 *
 * Seeds:
 *   - MainCategories & SubCategories
 *   - Products (various stock levels, visibility, seasons, new/bestseller)
 *   - Users (admin + customers)
 *   - Addresses & PhoneNumbers (linked to users)
 *   - Carts (linked to users)
 *   - Orders (all statuses: pending, prepared, shipped, delivered, canceled, rejected, refunded)
 *   - Reviews (visible & hidden)
 *   - Product media validation
 */

const legacyRemoteMedia = new Set([
  'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80',
  'https://images.unsplash.com/photo-1583743814966-41d7d4cf0716?w=400&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
]);

// ---------------------------------------------------------------------------
// 1. Main Categories
// ---------------------------------------------------------------------------
const mainCategories = [
  { name: 'Men' },
  { name: 'Women' },
];

// ---------------------------------------------------------------------------
// 2. Sub Categories (name + parent MainCategory name)
// ---------------------------------------------------------------------------
const subCategories = [
  { name: 'T-Shirts', parent: 'Men' },
  { name: 'Hoodies', parent: 'Men' },
  { name: 'Jeans', parent: 'Men' },
  { name: 'Pants', parent: 'Men' },
  { name: 'Shorts', parent: 'Men' },
  { name: 'Jackets', parent: 'Men' },
  { name: 'T-Shirts', parent: 'Women' },
  { name: 'Tops', parent: 'Women' },
  { name: 'Dresses', parent: 'Women' },
  { name: 'Skirts', parent: 'Women' },
  { name: 'Pants', parent: 'Women' },
  { name: 'Shorts', parent: 'Women' },
  { name: 'Jackets', parent: 'Women' },
];

// ---------------------------------------------------------------------------
// 3. Products (varied stock, visibility, seasons, categories)
// ---------------------------------------------------------------------------
const products = [
  // --- Men T-Shirts ---
  {
    name: 'Black Oversized T-Shirt',
    description: 'Comfortable oversized black t-shirt made from 100% cotton.',
    price: 350,
    stock: 15,
    images: ['/uploads/products/images/black-tshirt-1.jpg', '/uploads/products/images/black-tshirt-2.jpg'],
    videos: ['/uploads/products/videos/black-tshirt-demo.mp4'],
    category: { main: 'Men', sub: 'T-Shirts' },
    seasons: ['all_seasons'],
    isNew: true,
    isBestSeller: false,
    isVisible: true,
  },
  {
    name: 'White Basic T-Shirt',
    description: 'Classic white t-shirt with a perfect fit.',
    price: 250,
    stock: 8,
    images: ['/uploads/products/images/white-tshirt-1.jpg'],
    videos: [],
    category: { main: 'Men', sub: 'T-Shirts' },
    seasons: ['summer', 'spring'],
    isNew: false,
    isBestSeller: true,
    isVisible: true,
  },
  {
    name: 'Printed Graphic T-Shirt',
    description: 'Stylish graphic t-shirt with unique artwork.',
    price: 450,
    stock: 2, // low stock (<=3)
    images: ['/uploads/products/images/graphic-tshirt-1.jpg'],
    videos: [],
    category: { main: 'Men', sub: 'T-Shirts' },
    seasons: ['summer'],
    isNew: true,
    isBestSeller: false,
    isVisible: true,
  },
  // --- Men Hoodies ---
  {
    name: 'Classic Hoodie',
    description: 'Cozy classic hoodie with front pocket.',
    price: 750,
    stock: 20,
    images: ['/uploads/products/images/classic-hoodie-1.jpg'],
    videos: [],
    category: { main: 'Men', sub: 'Hoodies' },
    seasons: ['autumn', 'winter'],
    isNew: false,
    isBestSeller: true,
    isVisible: true,
  },
  {
    name: 'Zip-Up Hoodie',
    description: 'Modern zip-up hoodie with adjustable hood.',
    price: 850,
    stock: 0, // out of stock
    images: ['/uploads/products/images/zipup-hoodie-1.jpg'],
    videos: ['/uploads/products/videos/zipup-hoodie-demo.mp4'],
    category: { main: 'Men', sub: 'Hoodies' },
    seasons: ['autumn', 'winter', 'spring'],
    isNew: true,
    isBestSeller: false,
    isVisible: true,
  },
  // --- Men Jeans ---
  {
    name: 'Classic Blue Jeans',
    description: 'Timeless blue denim jeans.',
    price: 1200,
    stock: 10,
    images: ['/uploads/products/images/blue-jeans-1.jpg'],
    videos: [],
    category: { main: 'Men', sub: 'Jeans' },
    seasons: ['all_seasons'],
    isNew: false,
    isBestSeller: false,
    isVisible: true,
  },
  // --- Men Shorts (hidden) ---
  {
    name: 'Cotton Shorts',
    description: 'Comfortable cotton shorts for warm weather.',
    price: 400,
    stock: 12,
    images: ['/uploads/products/images/cotton-shorts-1.jpg'],
    videos: [],
    category: { main: 'Men', sub: 'Shorts' },
    seasons: ['summer'],
    isNew: false,
    isBestSeller: true,
    isVisible: false, // hidden product
  },
  // --- Women T-Shirts ---
  {
    name: 'Women Basic Top',
    description: 'Simple elegant basic top.',
    price: 300,
    stock: 15,
    images: ['/uploads/products/images/women-top-1.jpg'],
    videos: [],
    category: { main: 'Women', sub: 'T-Shirts' },
    seasons: ['all_seasons'],
    isNew: false,
    isBestSeller: false,
    isVisible: true,
  },
  {
    name: 'Women Casual Blouse',
    description: 'Chic casual blouse with flowy design.',
    price: 550,
    stock: 1, // low stock
    images: ['/uploads/products/images/casual-blouse-1.jpg'],
    videos: [],
    category: { main: 'Women', sub: 'Tops' },
    seasons: ['spring', 'summer', 'autumn'],
    isNew: true,
    isBestSeller: false,
    isVisible: true,
  },
  // --- Women Dresses ---
  {
    name: 'Summer Dress',
    description: 'Beautiful summer dress with floral pattern.',
    price: 800,
    stock: 5,
    images: ['/uploads/products/images/summer-dress-1.jpg', '/uploads/products/images/summer-dress-2.jpg'],
    videos: ['/uploads/products/videos/summer-dress-demo.mp4'],
    category: { main: 'Women', sub: 'Dresses' },
    seasons: ['summer'],
    isNew: true,
    isBestSeller: false,
    isVisible: true,
  },
  {
    name: 'Winter Dress',
    description: 'Warm winter dress with long sleeves.',
    price: 1100,
    stock: 0,
    images: ['/uploads/products/images/winter-dress-1.jpg'],
    videos: [],
    category: { main: 'Women', sub: 'Dresses' },
    seasons: ['winter'],
    isNew: false,
    isBestSeller: false,
    isVisible: true,
  },
  // --- Accessories ---
];

// ---------------------------------------------------------------------------
// 4. Users (admin + customers)
// ---------------------------------------------------------------------------
const users = [
  {
    name: 'Store Owner',
    email: 'admin@store.com',
    password: 'Admin@123456',
    role: 'admin',
  },
  {
    name: 'Ahmed Hassan',
    email: 'ahmed@customer.com',
    password: 'Password123!',
    role: 'customer',
  },
  {
    name: 'Sara Mohamed',
    email: 'sara@customer.com',
    password: 'Password123!',
    role: 'customer',
  },
  {
    name: 'Omar Ali',
    email: 'omar@customer.com',
    password: 'Password123!',
    role: 'customer',
  },
];

// ---------------------------------------------------------------------------
// 5. Addresses (linked to users)
// ---------------------------------------------------------------------------
const addresses = [
  { address: '123 Smart Village, Giza, Egypt', isDefault: true, userEmail: 'ahmed@customer.com' },
  { address: '456 Zamalek, Cairo, Egypt', isDefault: false, userEmail: 'ahmed@customer.com' },
  { address: '789 Nasr City, Cairo, Egypt', isDefault: true, userEmail: 'sara@customer.com' },
  { address: '101 Heliopolis, Cairo, Egypt', isDefault: true, userEmail: 'omar@customer.com' },
];

// ---------------------------------------------------------------------------
// 6. Phone Numbers (linked to users)
// ---------------------------------------------------------------------------
const phoneNumbers = [
  { number: '+201000000001', isDefault: true, userEmail: 'ahmed@customer.com' },
  { number: '+201000000002', isDefault: false, userEmail: 'ahmed@customer.com' },
  { number: '+201000000003', isDefault: true, userEmail: 'sara@customer.com' },
  { number: '+201000000004', isDefault: true, userEmail: 'omar@customer.com' },
];

// ---------------------------------------------------------------------------
// 7. Orders (all statuses)
// ---------------------------------------------------------------------------
// These will reference real created users/products/addresses/phones
const orderDefinitions = [
  // customer: ahmed, status: pending
  { userEmail: 'ahmed@customer.com', status: 'pending', items: [{ productName: 'White Basic T-Shirt', qty: 2, price: 250 }] },
  // customer: ahmed, status: prepared
  { userEmail: 'ahmed@customer.com', status: 'prepared', items: [{ productName: 'Classic Hoodie', qty: 1, price: 750 }] },
  // customer: sara, status: shipped
  { userEmail: 'sara@customer.com', status: 'shipped', items: [{ productName: 'Black Oversized T-Shirt', qty: 1, price: 350 }] },
  // customer: sara, status: delivered
  { userEmail: 'sara@customer.com', status: 'delivered', items: [{ productName: 'Summer Dress', qty: 1, price: 800 }] },
  // customer: omar, status: canceled
  { userEmail: 'omar@customer.com', status: 'canceled', items: [{ productName: 'Cargo Pants', qty: 1, price: 950 }] },
  // customer: omar, status: rejected
  { userEmail: 'omar@customer.com', status: 'rejected', items: [{ productName: 'Windbreaker Jacket', qty: 1, price: 1200 }] },
  // customer: ahmed, status: refunded
  { userEmail: 'ahmed@customer.com', status: 'refunded', items: [{ productName: 'Winter Dress', qty: 1, price: 1100 }] },
];

// ---------------------------------------------------------------------------
// 8. Reviews (visible & hidden)
// ---------------------------------------------------------------------------
const reviews = [
  { userEmail: 'sara@customer.com', rating: 5, comment: 'Excellent delivery and premium clothing quality!', isVisible: true },
  { userEmail: 'ahmed@customer.com', rating: 4, comment: 'Great products, fast shipping.', isVisible: true },
  { userEmail: 'omar@customer.com', rating: 3, comment: 'Good quality but sizing runs small.', isVisible: false }, // hidden
  { userEmail: 'sara@customer.com', rating: 5, comment: 'Will definitely shop again.', isVisible: true },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const createSampleMedia = async () => {
  const uploadsRoot = path.resolve(__dirname, 'uploads');
  const mediaPaths = products.flatMap((product) => [
    ...(product.images || []),
    ...(product.videos || []),
  ]);

  for (const mediaPath of mediaPaths) {
    if (!mediaPath.startsWith('/uploads/')) {
      throw new Error(`Seed media must be stored under uploads: ${mediaPath}`);
    }

    const localPath = path.resolve(uploadsRoot, mediaPath.slice('/uploads/'.length));
    const relativePath = path.relative(uploadsRoot, localPath);
    if (!relativePath || relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
      throw new Error(`Seed media path is outside uploads: ${mediaPath}`);
    }
    if (!fs.existsSync(localPath)) {
      throw new Error(`Seed media file does not exist: ${localPath}`);
    }
  }
};

const softDeleteKidsSeedData = async () => {
  const kidsCategory = await MainCategoryRepo.findOne({ name: 'Kids' });
  if (!kidsCategory) return;

  console.log('\n--- Soft-deleting unused Kids seed data ---');

  const kidsSubcategories = await SubCategoryRepo.findActive({ maincategory: kidsCategory._id });
  for (const subcategory of kidsSubcategories) {
    await SubCategoryRepo.softDelete(subcategory._id);
    console.log(`  ✓ Soft-deleted Kids subcategory: ${subcategory.name}`);
  }

  const kidsProduct = await ProductRepo.findOne({
    name: 'Kids Graphic T-Shirt',
    isDeleted: false,
    'categories.mainCategory': kidsCategory._id,
  });
  if (kidsProduct) {
    await ProductRepo.softDelete(kidsProduct._id);
    console.log(`  ✓ Soft-deleted Kids product: ${kidsProduct.name}`);
  }

  if (!kidsCategory.isDeleted) {
    await MainCategoryRepo.softDelete(kidsCategory._id);
    console.log('  ✓ Soft-deleted Kids main category');
  }
};

const seedMainCategories = async () => {
  console.log('\n--- Creating Main Categories ---');
  const created = [];
  for (const cat of mainCategories) {
    const existing = await MainCategoryRepo.findOne({ name: cat.name, isDeleted: false });
    if (existing) {
      console.log(`  ✓ Main category "${cat.name}" already exists`);
      created.push(existing);
      continue;
    }
    const doc = await MainCategoryRepo.create({ name: cat.name, subcategories: [], isDeleted: false });
    console.log(`  ✓ Created main category: ${doc.name}`);
    created.push(doc);
  }
  return created;
};

const seedSubCategories = async (mainCats) => {
  console.log('\n--- Creating Sub Categories ---');
  const mainCatMap = {};
  mainCats.forEach((c) => (mainCatMap[c.name] = c._id));

  const created = [];
  for (const sub of subCategories) {
    const existing = await SubCategoryRepo.findOne({ name: sub.name, isDeleted: false });
    if (existing) {
      console.log(`  ✓ Subcategory "${sub.name}" already exists`);
      created.push(existing);
      continue;
    }
    const parentId = mainCatMap[sub.parent];
    if (!parentId) {
      console.error(`  ✗ Main category "${sub.parent}" not found for subcategory "${sub.name}"`);
      continue;
    }
    const doc = await SubCategoryRepo.create({ maincategory: parentId, name: sub.name, isDeleted: false });
    console.log(`  ✓ Created subcategory: ${doc.name}`);
    created.push(doc);

    // Link subcategory to main category
    const parent = await MainCategoryRepo.getById(parentId);
    if (parent && !parent.subcategories.includes(doc._id)) {
      await MainCategoryRepo.model.findByIdAndUpdate(parentId, {
        $push: { subcategories: doc._id },
      });
    }
  }
  return created;
};

const seedProducts = async (mainCats, subCats) => {
  console.log('\n--- Creating Products ---');
  const mainCatMap = {};
  mainCats.forEach((c) => (mainCatMap[c.name] = c._id));
  const subCatMap = {};
  subCats.forEach((c) => (subCatMap[c.name] = c._id));

  for (const p of products) {
    const existing = await ProductRepo.findOne({ name: p.name, isDeleted: false });
    if (existing) {
      const images = existing.images.map((image, index) =>
        legacyRemoteMedia.has(image) ? p.images[index] ?? image : image,
      );
      const videos = existing.videos.map((video, index) =>
        legacyRemoteMedia.has(video) ? p.videos[index] ?? video : video,
      );
      const needsMigration = images.some((image, index) => image !== existing.images[index])
        || videos.some((video, index) => video !== existing.videos[index])
        || existing.stock < 0;
      if (needsMigration) {
        existing.images = images;
        existing.videos = videos;
        if (existing.stock < 0) existing.stock = 0;
        await existing.save();
        console.log(`  ✓ Updated legacy product data for "${p.name}"`);
      }
      console.log(`  ✓ Product "${p.name}" already exists`);
      continue;
    }

    const categories = [
      {
        mainCategory: mainCatMap[p.category.main],
        subCategory: subCatMap[p.category.sub],
      },
    ];

    await ProductRepo.create({
      name: p.name,
      description: p.description,
      price: p.price,
      stock: p.stock,
      images: p.images,
      videos: p.videos,
      categories,
      seasons: p.seasons,
      isNew: p.isNew,
      isBestSeller: p.isBestSeller,
      isVisible: p.isVisible,
      isDeleted: false,
    });
    console.log(`  ✓ Created product: ${p.name} (stock=${p.stock}, visible=${p.isVisible})`);
  }
};

const seedUsers = async () => {
  console.log('\n--- Creating Users ---');
  const created = [];
  for (const u of users) {
    const existing = await UserRepo.findOne({ email: u.email });
    if (existing) {
      console.log(`  ✓ User "${u.email}" already exists`);
      created.push(existing);
      continue;
    }
    const doc = await UserRepo.createUser({
      name: u.name,
      email: u.email.toLowerCase().trim(),
      password: u.password,
      role: u.role,
    });
    console.log(`  ✓ Created user: ${doc.email} (${doc.role})`);
    created.push(doc);
  }
  return created;
};

const seedAddresses = async (userMap) => {
  console.log('\n--- Creating Addresses ---');
  const created = [];
  for (const a of addresses) {
    const user = userMap[a.userEmail];
    if (!user) continue;

    const existing = await AddressRepo.findOne({ address: a.address, isDeleted: false });
    if (existing) {
      console.log(`  ✓ Address "${a.address}" already exists`);
      created.push(existing);
      continue;
    }

    const doc = await AddressRepo.create({ address: a.address, isDefault: a.isDefault, isDeleted: false });
    console.log(`  ✓ Created address: ${doc.address}`);

    // Link address to user
    await UserRepo.model.findByIdAndUpdate(user._id, {
      $addToSet: { addresses: doc._id },
    });
    created.push(doc);
  }
  return created;
};

const seedPhoneNumbers = async (userMap) => {
  console.log('\n--- Creating Phone Numbers ---');
  const created = [];
  for (const p of phoneNumbers) {
    const user = userMap[p.userEmail];
    if (!user) continue;

    const existing = await PhoneNumberRepo.findOne({ number: p.number, isDeleted: false });
    if (existing) {
      console.log(`  ✓ Phone "${p.number}" already exists`);
      created.push(existing);
      continue;
    }

    const doc = await PhoneNumberRepo.create({
      number: p.number,
      isDefault: p.isDefault,
      isDeleted: false,
    });
    console.log(`  ✓ Created phone: ${doc.number}`);

    // Link phone to user
    await UserRepo.model.findByIdAndUpdate(user._id, {
      $addToSet: { phoneNumbers: doc._id },
    });
    created.push(doc);
  }
  return created;
};

const seedOrders = async (userMap, productMap, addressMap, phoneMap) => {
  console.log('\n--- Creating Orders ---');
  for (const def of orderDefinitions) {
    const user = userMap[def.userEmail];
    if (!user) continue;

    const existingPending = await OrderRepo.findOne({ userId: user._id, status: def.status, isDeleted: false });
    if (existingPending) {
      console.log(`  ✓ Order (${def.status}) for ${def.userEmail} already exists`);
      continue;
    }

    // Build order items from real product data
    const orderItems = [];
    let total = 0;
    for (const item of def.items) {
      const product = productMap[item.productName];
      if (!product) {
        console.error(`  ✗ Product "${item.productName}" not found for order`);
        continue;
      }
      const price = product.price;
      orderItems.push({
        product: product._id,
        quantity: item.qty,
        price,
        previousPrice: null,
        isPriceChanged: false,
        isChanged: false,
      });
      total += item.qty * price;
    }
    if (orderItems.length === 0) continue;

    // Pick default address and phone for the user
    const userAddresses = await AddressRepo.getAll({
      _id: { $in: user.addresses },
      isDeleted: false,
    });
    const userPhones = await PhoneNumberRepo.getAll({
      _id: { $in: user.phoneNumbers },
      isDeleted: false,
    });
    const shippingAddress =
      userAddresses.find((a) => a.isDefault) || userAddresses[0];
    const phoneNumber =
      userPhones.find((p) => p.isDefault) || userPhones[0];
    if (!shippingAddress || !phoneNumber) {
      console.error(`  ✗ Missing address/phone for ${def.userEmail}`);
      continue;
    }

    await OrderRepo.create({
      userId: user._id,
      products: orderItems,
      shippingAddress: shippingAddress._id,
      phoneNumber: phoneNumber._id,
      status: def.status,
      total,
      canceledBy: null,
      rejectedBy: null,
      isDeleted: false,
    });
    console.log(`  ✓ Created order: ${def.status} for ${def.userEmail} (total=${total})`);
  }
};

const seedReviews = async (userMap) => {
  console.log('\n--- Creating Reviews ---');
  for (const r of reviews) {
    const user = userMap[r.userEmail];
    if (!user) continue;

    const existing = await ReviewRepo.findOne({
      userId: user._id,
      comment: r.comment,
      isDeleted: false,
    });
    if (existing) {
      console.log(`  ✓ Review by ${r.userEmail} already exists`);
      continue;
    }

    await ReviewRepo.create({
      userId: user._id,
      rating: r.rating,
      comment: r.comment,
      isVisible: r.isVisible,
      isDeleted: false,
    });
    console.log(`  ✓ Created review by ${r.userEmail} (rating=${r.rating}, visible=${r.isVisible})`);
  }
};

const seedCarts = async (userMap, productMap) => {
  console.log('\n--- Creating Carts ---');
  // Cart for ahmed with 2 items
  const ahmed = userMap['ahmed@customer.com'];
  if (ahmed) {
    const existingCart = await CartRepo.findOne({ userId: ahmed._id, isDeleted: false });
    if (!existingCart) {
      const items = [];
      let total = 0;
      for (const item of [
        { productName: 'Black Oversized T-Shirt', qty: 1 },
        { productName: 'White Basic T-Shirt', qty: 2 },
      ]) {
        const product = productMap[item.productName];
        if (!product) continue;
        items.push({ product: product._id, quantity: item.qty, price: product.price, previousPrice: null, isPriceChanged: false });
        total += item.qty * product.price;
      }
      if (items.length > 0) {
        await CartRepo.create({ userId: ahmed._id, products: items, isDeleted: false });
        console.log(`  ✓ Created cart for ahmed@customer.com (total=${total})`);
      }
    } else {
      console.log(`  ✓ Cart for ahmed@customer.com already exists`);
    }
  }
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
const seedDatabase = async () => {
  console.log('========================================');
  console.log('Starting Comprehensive Database Seeding...');
  console.log('========================================');

  try {
    await connectDB();

    await softDeleteKidsSeedData();
    await createSampleMedia();

    const mainCats = await seedMainCategories();
    await sleep(300);
    const subCats = await seedSubCategories(mainCats);
    await sleep(300);
    await seedProducts(mainCats, subCats);
    await sleep(300);

    const userDocs = await seedUsers();
    const userMap = {};
    userDocs.forEach((u) => (userMap[u.email] = u));

    await seedAddresses(userMap);
    await sleep(300);
    await seedPhoneNumbers(userMap);
    await sleep(300);

    // Build product map by name
    const allProducts = await ProductRepo.getAll({ isDeleted: false });
    const productMap = {};
    allProducts.forEach((p) => (productMap[p.name] = p));

    // Build address/phone maps
    const addressMap = {};
    const allAddresses = await AddressRepo.getAll({ isDeleted: false });
    allAddresses.forEach((a) => (addressMap[a.address] = a));
    const phoneMap = {};
    const allPhones = await PhoneNumberRepo.getAll({ isDeleted: false });
    allPhones.forEach((p) => (phoneMap[p.number] = p));

    await seedOrders(userMap, productMap, addressMap, phoneMap);
    await sleep(300);
    await seedCarts(userMap, productMap);
    await sleep(300);
    await seedReviews(userMap);

    console.log('\n========================================');
    console.log('Comprehensive database seeding completed!');
    console.log('========================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('\n✗ Seeding failed:', error.message);
    console.error(error.stack);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
