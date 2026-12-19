const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../src/models/User");
const Service = require("../src/models/Service");
const generateToken = require("../src/utils/generateToken");


let mongod = null;

async function connectTestDB() {
  if (mongoose.connection.readyState === 1) return;
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(), { serverSelectionTimeoutMS: 10000 });
}

async function disconnectTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongod) {
    await mongod.stop();
    mongod = null;
  }
}

async function clearCollections() {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

async function seedUser(overrides = {}) {
  const passwordHash = await bcrypt.hash("Password1!", 10);
  const user = await User.create({
    name: "Test User",
    email: `user_${Date.now()}_${Math.random().toString(36).slice(2)}@example.com`,
    passwordHash,
    ...overrides,
  });
  const token = generateToken(user._id);
  return { user, token };
}

async function seedService(userId, overrides = {}) {
  return Service.create({
    userId,
    name: "Test Service",
    url: "https://example.com",
    checkIntervalMinutes: 5,
    nextCheckAt: new Date(Date.now() - 1000),
    ...overrides,
  });
}

module.exports = { connectTestDB, disconnectTestDB, clearCollections, seedUser, seedService };
