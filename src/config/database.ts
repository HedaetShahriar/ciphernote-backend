import mongoose from "mongoose";

import { env } from "./env.js";

let connectionPromise: Promise<void> | null = null;

const connectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) return;

  // A serverless instance can be reused after its connection drops. Clear the
  // stale resolved promise before opening a new connection.
  if (connectionPromise && mongoose.connection.readyState === 0) {
    connectionPromise = null;
  }

  if (!connectionPromise) {
    connectionPromise = (async () => {
      await mongoose.connect(env.MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10_000,
      });
      await Promise.all(
        Object.values(mongoose.models).map((model) => model.init()),
      );
      console.log("MongoDB connected");
    })().catch((error) => {
      connectionPromise = null;
      console.error("MongoDB connection failed:", error);
      throw error;
    });
  }

  await connectionPromise;
};

export default connectDB;
