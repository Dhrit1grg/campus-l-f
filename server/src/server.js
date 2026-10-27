import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';

const port = Number(process.env.PORT || 4000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24 || process.env.JWT_SECRET.includes('replace-with')) {
  throw new Error('Set JWT_SECRET to a random value at least 24 characters long in server/.env.');
}

try {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/findly_campus');
  app.listen(port, () => console.log('Findly API listening on http://localhost:' + port));
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}
