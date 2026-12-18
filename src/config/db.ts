import mongoose from "mongoose";
import { env } from "./env.js";

let connectionPromise: Promise<typeof mongoose> | null = null;

export const connectDB = () => {
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).catch((error) => {
      connectionPromise = null; // let the next call try again
      throw error;
    });
  }
  return connectionPromise;
};
