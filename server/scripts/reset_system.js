const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' });

const Face = require('../models/Face');
const Alert = require('../models/Alert');

const reset = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha';
    console.log('Connecting to MongoDB:', uri);
    await mongoose.connect(uri);
    
    console.log('Clearing faces collection...');
    await Face.deleteMany({});
    
    console.log('Clearing alerts collection...');
    await Alert.deleteMany({});
    
    console.log('✅ System reset successful!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Reset failed:', err);
    process.exit(1);
  }
};

reset();
