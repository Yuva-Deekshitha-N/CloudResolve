const { MongoMemoryServer } = require("mongodb-memory-server");

module.exports = async function () {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_TEST_URI = mongod.getUri();
  process.env.JWT_SECRET = "test-secret";
  global.__MONGOD__ = mongod;
};
