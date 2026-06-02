require('dotenv').config();
const { connectDB } = require('../src/config/database');
const User = require('../src/models/User');
require('../src/models/associations');

const seed = async () => {
  try {
    await connectDB();

    const adminEmail = 'admin@taskflow.dev';
    const existing = await User.findByEmail(adminEmail);

    if (existing) {
      console.log(`✅ Admin already exists: ${adminEmail}`);
      process.exit(0);
    }

    await User.create({
      name: 'Super Admin',
      email: adminEmail,
      password: 'Admin123',
      role: 'admin',
    });

    console.log('✅ Admin user seeded successfully!');
    console.log('   Email:    admin@taskflow.dev');
    console.log('   Password: Admin123');
    console.log('   Role:     admin');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  } finally {
    process.exit(0);
  }
};

seed();
