import 'dotenv/config';
import mongoose from 'mongoose';
import { hashPassword } from '../services/passwords.js';
import User from '../models/User.js';
import Item from '../models/Item.js';

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/findly_campus');
const email = 'demo@campus.edu';
let demo = await User.findOne({ email });
if (!demo) demo = await User.create({ name: 'Demo Student', email, passwordHash: await hashPassword('Demo@123'), emailVerified: true });
if (!(await Item.exists({ title: 'Black laptop backpack with club sticker' }))) {
  const other = await User.findOne({ email: 'riya@campus.edu' }) || await User.create({ name: 'Riya', email: 'riya@campus.edu', passwordHash: await hashPassword('Campus@123'), emailVerified: true });
  const kabir = await User.findOne({ email: 'kabir@campus.edu' }) || await User.create({ name: 'Kabir', email: 'kabir@campus.edu', passwordHash: await hashPassword('Campus@123'), emailVerified: true });
  await Item.insertMany([
    { type: 'lost', category: 'Bag', color: 'Black', zone: 'Library', dateFrom: '2026-08-18', dateTo: '2026-08-19', title: 'Black laptop backpack with club sticker', description: 'HP laptop backpack, blue bottle and coding club sticker on the front pocket.', reportedBy: demo._id },
    { type: 'found', category: 'Bag', color: 'Black', zone: 'Academic Block', dateFrom: '2026-08-19', dateTo: '2026-08-19', title: 'Black backpack found near Lab 2', description: 'Black laptop backpack with HP logo, blue bottle and coding club sticker.', reportedBy: other._id },
    { type: 'lost', category: 'Electronics', color: 'White', zone: 'Cafeteria', dateFrom: '2026-08-17', dateTo: '2026-08-17', title: 'White wireless earbuds case', description: 'White earbuds charging case with a scratch near the hinge.', reportedBy: kabir._id },
    { type: 'found', category: 'Electronics', color: 'White', zone: 'Library', dateFrom: '2026-08-18', dateTo: '2026-08-20', title: 'Earbuds case found by the reading tables', description: 'Small white charging case. There is a noticeable scratch close to the hinge.', reportedBy: other._id },
    { type: 'lost', category: 'Keys', color: 'Silver', zone: 'Main Gate', dateFrom: '2026-08-16', dateTo: '2026-08-17', title: 'Two silver keys with red keychain', description: 'Two keys attached to a red keychain with a small football charm.', reportedBy: demo._id },
    { type: 'found', category: 'ID / Cards', color: 'Blue', zone: 'Admin Block', dateFrom: '2026-08-19', dateTo: '2026-08-19', title: 'Blue card holder', description: 'Blue card holder with a student ID and metro card inside.', reportedBy: kabir._id }
  ]);
}
console.log('Demo data is ready. Sign in with demo@campus.edu / Demo@123');
console.log('Other seed accounts: riya@campus.edu and kabir@campus.edu / Campus@123');
await mongoose.disconnect();
