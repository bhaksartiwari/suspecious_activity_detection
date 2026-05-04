const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

async function checkUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha');
    console.log('✅ Connected to MongoDB');
    
    const user = await User.findOne({ email: 'admin@surksha.com' });
    if (user) {
      console.log('✅ User found:', user.email);
      console.log('Role:', user.role);
    } else {
      console.log('❌ User NOT found: admin@surksha.com');
      const allUsers = await User.find({}, 'email');
      console.log('Available users:', allUsers.map(u => u.email));
    }
  } catch (err) {
    console.error('❌ Error checking user:', err);
  } finally {
    mongoose.disconnect();
  }
}

checkUser();
