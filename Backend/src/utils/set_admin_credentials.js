require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const UserDetails = require('../models/UserDetails');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD_RAW = process.env.ADMIN_PASSWORD;
const ADMIN_NAME = process.env.ADMIN_NAME || 'Nestom Administrator';

async function setAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD_RAW) {
    console.error('❌ Please set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before running this script.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nestom');
    console.log('Connected to MongoDB');

    let user = await User.findOne({ email: ADMIN_EMAIL.toLowerCase().trim() }).select('+password');
    if (!user) {
      console.log(`Creating new admin account for ${ADMIN_EMAIL}...`);
      user = new User({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL.toLowerCase().trim(),
        password: ADMIN_PASSWORD_RAW,
        is_admin: true,
        role: 'admin',
      });
      await user.save();
    } else {
      console.log(`Updating admin privileges and password for ${ADMIN_EMAIL}...`);
      user.name = ADMIN_NAME;
      user.is_admin = true;
      user.role = 'admin';
      user.password = ADMIN_PASSWORD_RAW;
      await user.save();
    }

    let details = await UserDetails.findOne({ user: user._id });
    if (!details) {
      details = await UserDetails.create({
        user: user._id,
        name: user.name,
        email: user.email,
        address: 'Nestom Executive Atelier',
        country: 'India',
        bio: 'Atelier Administrator for Nestom Luxury Home Curation.',
        preferred_style: 'Modern Luxury',
      });
      user.details = details._id;
      await user.save();
    }

    console.log(`Admin account configured and verified for ${user.email}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error setting admin credentials:', err.message);
    process.exit(1);
  }
}

setAdmin();
