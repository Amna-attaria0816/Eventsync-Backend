const mongoose = require("mongoose");

const cache = global.mongooseCache || (global.mongooseCache = { conn: null, promise: null });

const connectDB = async () => {
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(process.env.MONGO_URI).then((m) => m);
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  console.log("MongoDB connected");
  return cache.conn;
};

module.exports = connectDB;
