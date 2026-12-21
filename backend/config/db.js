const mongoose = require('mongoose');
const env = require('./env');

async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });
  return conn;
}

module.exports = { connectDB };
