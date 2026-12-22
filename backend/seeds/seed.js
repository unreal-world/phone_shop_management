const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Product = require('../src/models/Product');

const sampleProducts = [
  {
    productName: 'Xiaomi Redmi Note 13 6GB/128GB',
    brand: 'Xiaomi',
    price: 4290000,
    stockQuantity: 45,
    description: 'Man hinh AMOLED 120Hz, Snapdragon 685, pin 5000mAh',
    image: 'https://cdn.tgdd.vn/Products/Images/42/309831/xiaomi-redmi-note-13-den-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy A15 8GB/128GB',
    brand: 'Samsung',
    price: 4490000,
    stockQuantity: 50,
    description: 'Man hinh Super AMOLED, Helio G99, pin 5000mAh',
    image: 'https://cdn.tgdd.vn/Products/Images/42/319326/samsung-galaxy-a15-xanh-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'Vivo V30e 8GB/256GB',
    brand: 'Vivo',
    price: 8490000,
    stockQuantity: 22,
    description: 'Thiet ke sieu mong, camera vong sang Aura, Snapdragon 6 Gen 1',
    image: 'https://cdn.tgdd.vn/Products/Images/42/323380/vivo-v30e-nau-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'OPPO Reno 11 5G 8GB/256GB',
    brand: 'OPPO',
    price: 9990000,
    stockQuantity: 18,
    description: 'Chuyen gia chan dung, sac nhanh SuperVOOC 67W',
    image: 'https://cdn.tgdd.vn/Products/Images/42/313366/oppo-reno11-5g-xanh-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 13 128GB',
    brand: 'Apple',
    price: 13490000,
    stockQuantity: 30,
    description: 'Chip A15 Bionic manh me, thiet ke vien nhom sang trong',
    image: 'https://cdn.tgdd.vn/Products/Images/42/250258/iphone-13-starlight-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'Xiaomi 14 12GB/256GB',
    brand: 'Xiaomi',
    price: 18490000,
    stockQuantity: 25,
    description: 'Ong kinh Leica cao cap, Snapdragon 8 Gen 3 dinh cao',
    image: 'https://cdn.tgdd.vn/Products/Images/42/321899/xiaomi-14-black-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy S24 Ultra 256GB',
    brand: 'Samsung',
    price: 26990000,
    stockQuantity: 20,
    description: 'Khung vien Titan, Galaxy AI thong minh, but S-Pen',
    image: 'https://cdn.tgdd.vn/Products/Images/42/307174/samsung-galaxy-s24-ultra-xam-thumb-600x600.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 15 Pro Max 256GB',
    brand: 'Apple',
    price: 29990000,
    stockQuantity: 15,
    description: 'Khung vien Titan, chip A17 Pro, camera zoom quang hoc 5x',
    image: 'https://cdn.tgdd.vn/Products/Images/42/305658/iphone-15-pro-max-titan-tu-nhien-thumb-600x600.jpg',
    isDeleted: false,
  },
];

const seed = async () => {
  await connectDB();

  try {
    const existingAdmin = await User.findOne({ username: 'admin' });
    if (!existingAdmin) {
      await User.create({
        username: 'admin',
        password: 'admin123',
        fullName: 'Administrator',
        email: 'admin@phonestore.com',
        phoneNumber: '0987654321',
        role: 'ADMIN',
        isActive: true,
      });
      console.log('Seeded default admin account (admin / admin123)');
    } else {
      console.log('Admin account already exists, skipped.');
    }

    const existingStaff = await User.findOne({ username: 'nv01' });
    if (!existingStaff) {
      await User.create({
        username: 'nv01',
        password: 'nv01',
        fullName: 'Nhân viên 01',
        email: 'nv01@phonestore.com',
        phoneNumber: '0912345678',
        role: 'STAFF',
        isActive: true,
      });
      console.log('Seeded default staff account (nv01 / nv01)');
    } else {
      console.log('Staff account already exists, skipped.');
    }

    let insertedCount = 0;
    for (const item of sampleProducts) {
      const exists = await Product.findOne({ productName: item.productName });
      if (!exists) {
        await Product.create(item);
        insertedCount += 1;
      }
    }
    console.log(`Seeded ${insertedCount} new products (total sample: ${sampleProducts.length}).`);
  } finally {
    await mongoose.disconnect();
  }
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
