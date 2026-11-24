import mongoose from 'mongoose';
import { config } from '../../config/index.js';
import { logger } from '../../shared/utilities/logger.js';

let isConnected = false;

export async function connectDatabase(): Promise<boolean> {
  if (isConnected) return true;

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 2000,
    });
    isConnected = true;
    logger.info('MongoDB connected successfully', { operation: 'DatabaseConnection' });
    return true;
  } catch (err: any) {
    logger.warn(`MongoDB connection failed (${err.message}). Using In-Memory Storage Engine for development/test mode.`, {
      operation: 'DatabaseConnection',
      data: { uri: config.MONGODB_URI },
    });
    isConnected = false;
    return false;
  }
}

export function isDatabaseConnected(): boolean {
  return isConnected;
}

export async function disconnectDatabase(): Promise<void> {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB disconnected', { operation: 'DatabaseConnection' });
  }
}
