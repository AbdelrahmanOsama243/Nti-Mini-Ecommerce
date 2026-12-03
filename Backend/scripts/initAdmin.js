require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { UserRepo } = require('../Repos');

/**
 * Initializes the Store Owner (Admin) account securely.
 * Run once via: npm run init-admin
 */
const initAdmin = async () => {
  try {
    await connectDB();

    const existingAdmin = await UserRepo.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log(`Admin account already exists: ${existingAdmin.email}`);
      process.exit(0);
    }

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@store.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
    const adminName = process.env.ADMIN_NAME || 'Store Owner';

    // Password is automatically hashed by the User model's pre-save hook
    const admin = await UserRepo.createUser({
      name: adminName,
      email: adminEmail.toLowerCase().trim(),
      password: adminPassword,
      role: 'admin',
    });

    console.log('--------------------------------------------------');
    console.log('Admin account created successfully!');
    console.log(`Email: ${admin.email}`);
    console.log(`Role:  ${admin.role}`);
    console.log('--------------------------------------------------');
    console.log('Remember to change default credentials in production.');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Failed to initialize admin account:', error.message);
    process.exit(1);
  }
};

initAdmin();
