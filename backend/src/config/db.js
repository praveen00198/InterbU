import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let isConnected = false;

/**
 * Connects to local MongoDB using Mongoose.
 * If MongoDB is unreachable, returns false so repositories can fall back to local JSON storage.
 */
export async function connectDatabase() {
  if (isConnected) return true;

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    logger.info(`MongoDB connected at ${env.MONGO_URI}`);
    return true;
  } catch (err) {
    isConnected = false;
    logger.warn(`MongoDB connection failed (${err.message}). Using local JSON file store fallback.`);
    return false;
  }
}

export function isDatabaseConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}

export async function disconnectDatabase() {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
  }
}
