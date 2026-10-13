require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = 'admin@babystore.com';
    const password = 'AdminPass123';

    const existingAdmin = await User.findOne({ email });

if (existingAdmin) {
  console.log('Admin account already exists');
  return;
}

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = new User({
      name: 'Baby Store Admin',
      email,
      password: hashedPassword,
      role: 'admin'
    });

    await admin.save();

    console.log('Admin account created successfully');
  } catch (error) {
    console.log('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();