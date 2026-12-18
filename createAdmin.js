require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const connectDB = require('./config/connect');
const User = require('./models/UserSchema');

const createAdmin = async () => {
  try {
    await connectDB();

    const adminName = process.env.ADMIN_NAME;
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminName || !adminEmail || !adminPassword) {
      throw new Error('Admin data is incomplete in file .env');
    }

    if (adminPassword.length < 12) {
      throw new Error('Admin password must be at least 12 characters long');
    }

    const existingUser = await User.findOne({
      email: adminEmail,
    });

    if (existingUser) {
      if (existingUser.type === 'Admin') {
        console.log('The Admin account is already available.');
      } else {
        console.log(
          'The email is already in use by an account with a different role.'
        );
      }

      return;
    }

    const hashedPassword = await bcrypt.hash(
      adminPassword,
      12
    );

    const admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      type: 'Admin',
      granted: 'granted',
    });

    console.log('===========================================');
    console.log('   PROPEASE ADMIN SUCCESSFULLY CREATED');
    console.log('================================');
    console.log('Nama  :', admin.name);
    console.log('Email :', admin.email);
    console.log('Role  :', admin.type);
    console.log('Status: Berhasil');
    console.log('===========================================');

  } catch (error) {
    console.error('Failed to create Admin:', error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();