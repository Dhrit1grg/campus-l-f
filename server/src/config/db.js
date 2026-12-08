import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

export async function connectDb(uri = env.MONGODB_URI) {
  await mongoose.connect(uri);
  logger.info({ db: mongoose.connection.name }, 'Connected to MongoDB');
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
