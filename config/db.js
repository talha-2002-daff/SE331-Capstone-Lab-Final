const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    console.log('In-memory MongoDB connected');
    return { isMemory: true };
  }

  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/survey_builder';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('MongoDB connected');
  return { isMemory: false };
}

module.exports = connectDB;
