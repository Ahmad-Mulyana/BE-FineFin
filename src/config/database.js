import mongoose from "mongoose";
import config from "./index.js";

let connectionPromise;

export const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) return;

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(config.mongoDbUrl, {
      serverSelectionTimeoutMS: 10000,
    }).finally(() => {
      connectionPromise = undefined;
    });
  }

  await connectionPromise;
};
