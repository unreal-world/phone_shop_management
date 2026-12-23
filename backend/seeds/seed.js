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
    description: 'Màn hình AMOLED 120Hz, Snapdragon 685, pin 5000mAh',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658619/phonestore/products/qh4s1k2wi7h9vkqticw1.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy A15 8GB/128GB',
    brand: 'Samsung',
    price: 4490000,
    stockQuantity: 50,
    description: 'Màn hình Super AMOLED, Helio G99, pin 5000mAh',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658607/phonestore/products/wjojrlamqwc4zuyeivj6.jpg',
    isDeleted: false,
  },
  {
    productName: 'Vivo V30e 8GB/256GB',
    brand: 'Vivo',
    price: 8490000,
    stockQuantity: 22,
    description: 'Thiết kế siêu mỏng, camera vòng sáng Aura, Snapdragon 6 Gen 1',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658592/phonestore/products/jni5shfcmio9amwgd96s.jpg',
    isDeleted: false,
  },
  {
    productName: 'OPPO Reno 11 5G 8GB/256GB',
    brand: 'OPPO',
    price: 9990000,
    stockQuantity: 18,
    description: 'Chuyên gia chân dung, sạc nhanh SuperVOOC 67W',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658582/phonestore/products/thubuqvoxvfxwdhhddb7.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 13 128GB',
    brand: 'Apple',
    price: 13490000,
    stockQuantity: 30,
    description: 'Chip A15 Bionic mạnh mẽ, thiết kế viền nhôm sang trọng',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658572/phonestore/products/dcijpue71ld0w0ym8mfv.jpg',
    isDeleted: false,
  },
  {
    productName: 'Xiaomi 14 12GB/256GB',
    brand: 'Xiaomi',
    price: 18490000,
    stockQuantity: 25,
    description: 'Ống kính Leica cao cấp, Snapdragon 8 Gen 3 đỉnh cao',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658562/phonestore/products/obo090im26x0howhpfv5.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy S24 Ultra 256GB',
    brand: 'Samsung',
    price: 26990000,
    stockQuantity: 20,
    description: 'Khung viền Titan, Galaxy AI thông minh, bút S-Pen',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658539/phonestore/products/icis9q6oknovnuvybqeo.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 15 Pro Max 256GB',
    brand: 'Apple',
    price: 29990000,
    stockQuantity: 15,
    description: 'Khung viền Titan, chip A17 Pro, camera zoom quang học 5x',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797658363/phonestore/products/vvlw7cu1sakc1i3p6qeq.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 16 Pro Max 256GB',
    brand: 'Apple',
    price: 34990000,
    stockQuantity: 16,
    description: 'Khung Titan cao cấp, chip A18 Pro, nút Camera Control, màn hình 6.9 inch 120Hz',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999934/phonestore/products/sqzdcbszpcp73hrzlasu.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 16 128GB',
    brand: 'Apple',
    price: 22490000,
    stockQuantity: 24,
    description: 'Chip A18 mạnh mẽ, nút Tác vụ và Camera Control, camera Fusion 48MP',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999935/phonestore/products/xl4xrpkzn1hcjhgakkg0.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 15 128GB',
    brand: 'Apple',
    price: 19490000,
    stockQuantity: 28,
    description: 'Dynamic Island, chip A16 Bionic, cổng USB-C tiện lợi, camera chính 48MP',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999935/phonestore/products/p3eh62cbgz4qnoyme4sp.jpg',
    isDeleted: false,
  },
  {
    productName: 'iPhone 14 128GB',
    brand: 'Apple',
    price: 16490000,
    stockQuantity: 20,
    description: 'Màn hình Super Retina XDR 6.1 inch, chip A15 Bionic 5 nhân GPU, kháng nước IP68',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999936/phonestore/products/eilobucswedjt3mo1vgk.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy Z Fold6 12GB/256GB',
    brand: 'Samsung',
    price: 38990000,
    stockQuantity: 10,
    description: 'Điện thoại gập cao cấp, Snapdragon 8 Gen 3 for Galaxy, hỗ trợ Galaxy AI và S-Pen',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999937/phonestore/products/mfddfdqr1kl4ngboirvk.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy Z Flip6 12GB/256GB',
    brand: 'Samsung',
    price: 24990000,
    stockQuantity: 14,
    description: 'Thiết kế gập vỏ sò nhỏ gọn, camera 50MP, màn hình phụ FlexWindow thông minh',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999938/phonestore/products/xraeebgoaigc3ld1ujgi.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy S24 FE 8GB/128GB',
    brand: 'Samsung',
    price: 14990000,
    stockQuantity: 26,
    description: 'Màn hình Dynamic AMOLED 2X 6.7 inch 120Hz, Exynos 2400e, trợ lý Galaxy AI',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999938/phonestore/products/wtijbyq0ooiw47q4ogqu.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy A55 5G 8GB/128GB',
    brand: 'Samsung',
    price: 9490000,
    stockQuantity: 35,
    description: 'Khung kim loại sang trọng, Exynos 1480, camera 50MP OIS chụp đêm sắc nét',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999939/phonestore/products/if71clzu53fo8kfm7o2r.jpg',
    isDeleted: false,
  },
  {
    productName: 'Samsung Galaxy A35 5G 8GB/128GB',
    brand: 'Samsung',
    price: 7490000,
    stockQuantity: 32,
    description: 'Mặt lưng kính Gorilla Glass Victus+, Super AMOLED 120Hz, kháng nước IP67',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999940/phonestore/products/leyumnc3hzl3a0l1mqz9.jpg',
    isDeleted: false,
  },
  {
    productName: 'Xiaomi 14T Pro 12GB/512GB',
    brand: 'Xiaomi',
    price: 16990000,
    stockQuantity: 18,
    description: 'Ống kính Leica Summilux, Dimensity 9300+, màn hình 144Hz, sạc nhanh 120W',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999941/phonestore/products/ugstmw4lhcmw9k4bxfp9.jpg',
    isDeleted: false,
  },
  {
    productName: 'Xiaomi Redmi Note 13 Pro 5G 8GB/256GB',
    brand: 'Xiaomi',
    price: 8290000,
    stockQuantity: 30,
    description: 'Camera 200MP chống rung OIS, Snapdragon 7s Gen 2, màn hình 1.5K AMOLED 120Hz',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999942/phonestore/products/te8abawx7tpwhvwp95dr.jpg',
    isDeleted: false,
  },
  {
    productName: 'Xiaomi POCO X6 Pro 5G 8GB/256GB',
    brand: 'Xiaomi',
    price: 7990000,
    stockQuantity: 28,
    description: 'Hiệu năng gaming mạnh mẽ với Dimensity 8300-Ultra, màn hình CrystalRes 120Hz',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999942/phonestore/products/rd8ynwfecb6njdrydpsw.jpg',
    isDeleted: false,
  },
  {
    productName: 'Xiaomi Redmi 14C 4GB/128GB',
    brand: 'Xiaomi',
    price: 3290000,
    stockQuantity: 55,
    description: 'Màn hình lớn 6.88 inch 120Hz, pin 5160mAh bền bỉ, camera kép AI 50MP',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999943/phonestore/products/ipork1688rv9vhrpwhu0.jpg',
    isDeleted: false,
  },
  {
    productName: 'OPPO Find X8 16GB/512GB',
    brand: 'OPPO',
    price: 22990000,
    stockQuantity: 12,
    description: 'Camera Hasselblad chuyên nghiệp, Dimensity 9400, pin Silicon-Carbon 5630mAh',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999944/phonestore/products/cnycgek7ghsr78y94g2y.jpg',
    isDeleted: false,
  },
  {
    productName: 'OPPO Reno12 5G 12GB/256GB',
    brand: 'OPPO',
    price: 11990000,
    stockQuantity: 22,
    description: 'Thiết kế sóng bạc thời trang, AI Portrait xóa vật thể, sạc nhanh SuperVOOC 80W',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1798000163/phonestore/products/mtebqrifbkjusqmhywox.jpg',
    isDeleted: false,
  },
  {
    productName: 'OPPO A3 6GB/128GB',
    brand: 'OPPO',
    price: 4690000,
    stockQuantity: 40,
    description: 'Độ bền chuẩn quân đội chống va đập, sạc nhanh 45W, pin 5100mAh',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999947/phonestore/products/f0hkjvbavuawbipxdjns.jpg',
    isDeleted: false,
  },
  {
    productName: 'Vivo V40 Lite 8GB/256GB',
    brand: 'Vivo',
    price: 7990000,
    stockQuantity: 25,
    description: 'Vòng sáng Aura AI chụp chân dung, sạc siêu tốc 80W, màn hình AMOLED 120Hz',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999948/phonestore/products/smbfy6mlzdpjapmlhcvh.jpg',
    isDeleted: false,
  },
  {
    productName: 'Vivo Y28 8GB/128GB',
    brand: 'Vivo',
    price: 5490000,
    stockQuantity: 38,
    description: 'Pin siêu khủng 6000mAh dùng 2 ngày, loa kép âm thanh sống động, sạc nhanh 44W',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999949/phonestore/products/wgowmwzobhupiewcdche.jpg',
    isDeleted: false,
  },
  {
    productName: 'Realme C65 8GB/128GB',
    brand: 'Realme',
    price: 4290000,
    stockQuantity: 42,
    description: 'Thiết kế siêu mỏng 7.64mm, sạc nhanh 45W, tính năng cử chỉ không chạm Air Gestures',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1797999949/phonestore/products/djgchx3074iqwi922kr4.jpg',
    isDeleted: false,
  },
  {
    productName: 'OnePlus 12 16GB/512GB',
    brand: 'OnePlus',
    price: 21490000,
    stockQuantity: 15,
    description: 'Snapdragon 8 Gen 3, camera Hasselblad thế hệ 4, sạc nhanh SuperVOOC 100W',
    image: 'https://res.cloudinary.com/rhkv0rwo/image/upload/v1798000164/phonestore/products/m6jowq3zffsxtmalzosz.jpg',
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
