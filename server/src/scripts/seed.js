import 'dotenv/config';
import mongoose from 'mongoose';
import { hashPassword } from '../services/passwords.js';
import { ensureDefaultMeta } from '../controllers/metaController.js';
import { rematchAll } from '../services/matchRunner.js';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Notification from '../models/Notification.js';

const SEED_PHOTOS = {
  Bag: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
  Electronics: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80',
  'ID / Cards': 'https://images.unsplash.com/photo-1632372903381-25a4872db53c?auto=format&fit=crop&w=800&q=80',
  Keys: 'https://images.unsplash.com/photo-1732812608429-67bd0ff463ae?auto=format&fit=crop&w=800&q=80',
  Bottle: 'https://images.unsplash.com/photo-1619020986176-50be596d0c02?auto=format&fit=crop&w=800&q=80',
  Books: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=80'
};

function withPhoto(doc) {
  const url = SEED_PHOTOS[doc.category] || '';
  return url ? { ...doc, photoUrl: url, photos: [{ url, thumbUrl: url }] } : doc;
}

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/findly_campus');
await ensureDefaultMeta();

async function ensureUser({ name, email, password, role = 'user' }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name,
      email,
      passwordHash: await hashPassword(password),
      role,
      emailVerified: true
    });
  }
  return user;
}

const demo = await ensureUser({ name: 'Demo Student', email: 'demo@campus.edu', password: 'Demo@123' });
const riya = await ensureUser({ name: 'Riya Sharma', email: 'riya@campus.edu', password: 'Campus@123' });
const kabir = await ensureUser({ name: 'Kabir Verma', email: 'kabir@campus.edu', password: 'Campus@123' });
await ensureUser({ name: 'Campus Security', email: 'security@campus.edu', password: 'Security@123', role: 'security' });
await ensureUser({ name: 'Findly Admin', email: 'admin@campus.edu', password: 'Admin@123', role: 'admin' });

if (!(await Item.exists({ title: 'Black laptop backpack with club sticker' }))) {
  await Item.insertMany(
    [
      {
        type: 'lost',
        category: 'Bag',
        color: 'Black',
        brand: 'HP',
        zone: 'Library',
        dateFrom: '2026-08-18',
        dateTo: '2026-08-19',
        title: 'Black laptop backpack with club sticker',
        description: 'HP laptop backpack, blue bottle and coding club sticker on the front pocket.',
        reportedBy: demo._id
      },
      {
        type: 'found',
        category: 'Bag',
        color: 'Black',
        brand: 'HP',
        zone: 'Academic Block',
        dateFrom: '2026-08-19',
        dateTo: '2026-08-19',
        title: 'Black backpack found near Lab 2',
        description: 'Black laptop backpack with HP logo, blue bottle and coding club sticker.',
        privateDetails: 'Has a spare USB-C cable in the small inner zip pocket.',
        reportedBy: riya._id
      },
      {
        type: 'lost',
        category: 'Electronics',
        color: 'White',
        zone: 'Cafeteria',
        dateFrom: '2026-08-17',
        dateTo: '2026-08-17',
        title: 'White wireless earbuds case',
        description: 'White earbuds charging case with a scratch near the hinge.',
        reportedBy: kabir._id
      },
      {
        type: 'found',
        category: 'Electronics',
        color: 'White',
        zone: 'Library',
        dateFrom: '2026-08-18',
        dateTo: '2026-08-20',
        title: 'Earbuds case found by the reading tables',
        description: 'Small white charging case. There is a noticeable scratch close to the hinge.',
        privateDetails: 'Only the left earbud is inside.',
        reportedBy: riya._id
      },
      {
        type: 'lost',
        category: 'Keys',
        color: 'Silver',
        zone: 'Main Gate',
        dateFrom: '2026-08-16',
        dateTo: '2026-08-17',
        title: 'Two silver keys with red keychain',
        description: 'Two keys attached to a red keychain with a small football charm.',
        reportedBy: demo._id
      },
      {
        type: 'found',
        category: 'ID / Cards',
        color: 'Blue',
        zone: 'Admin Block',
        dateFrom: '2026-08-19',
        dateTo: '2026-08-19',
        title: 'Blue card holder',
        description: 'Blue card holder with a student ID and metro card inside.',
        privateDetails: 'Student ID ends in 4821.',
        reportedBy: kabir._id
      },
      {
        type: 'found',
        category: 'Bottle',
        color: 'Green',
        brand: 'Milton',
        zone: 'Sports Complex',
        dateFrom: '2026-08-20',
        dateTo: '2026-08-20',
        title: 'Green insulated steel bottle',
        description: 'Left on the basketball court bleachers.',
        reportedBy: riya._id
      },
      {
        type: 'lost',
        category: 'Books',
        color: 'Blue',
        zone: 'Academic Block',
        dateFrom: '2026-08-20',
        dateTo: '2026-08-20',
        title: 'Data Structures notebook',
        description: 'Blue spiral notebook with handwritten algorithms notes.',
        reportedBy: demo._id
      }
    ].map(withPhoto)
  );

  await rematchAll();
  await Notification.create({
    user: demo._id,
    type: 'system',
    title: 'Welcome to Findly Campus',
    body: 'Your smart matches and claim updates will appear here in real time.',
    link: '/app/matches'
  });
}

console.log('Seed complete:');
console.log('  Student:  demo@campus.edu / Demo@123');
console.log('  Security: security@campus.edu / Security@123');
console.log('  Admin:    admin@campus.edu / Admin@123');
await mongoose.disconnect();
