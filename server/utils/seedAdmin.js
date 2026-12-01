const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminName = process.env.ADMIN_NAME || 'Placement Administrator';
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@campushire.edu').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      if (existingAdmin.role !== 'admin') {
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log(`Updated existing user (${adminEmail}) to admin role.`);
      } else {
        console.log(`Admin user already exists: ${adminEmail}`);
      }
      return;
    }

    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
    });

    console.log(`Initial admin seeded successfully: ${adminEmail}`);
  } catch (error) {
    console.error('Failed to seed admin:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedAdmin();
