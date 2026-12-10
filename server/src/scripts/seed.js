import 'dotenv/config';
import mongoose from 'mongoose';
import { hashPassword } from '../services/passwords.js';
import { hashToken } from '../services/tokens.js';
import { ensureDefaultMeta } from '../controllers/metaController.js';
import { rematchAll } from '../services/matchRunner.js';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';

function daysAgo(n) {
  return new Date(Date.now() - n * 86400000);
}

const ITEM_PHOTOS = {
  backpack:
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
  earbuds:
    'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80',
  headphones:
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  watch:
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
  wallet:
    'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80',
  cardHolder:
    'https://images.unsplash.com/photo-1632372903381-25a4872db53c?auto=format&fit=crop&w=800&q=80',
  keys:
    'https://images.unsplash.com/photo-1732812608429-67bd0ff463ae?auto=format&fit=crop&w=800&q=80',
  bottle:
    'https://images.unsplash.com/photo-1619020986176-50be596d0c02?auto=format&fit=crop&w=800&q=80',
  notebook:
    'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=80',
  hoodie:
    'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80',
  glasses:
    'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
  laptop:
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
  calculator:
    'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=800&q=80',
  umbrella:
    'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?auto=format&fit=crop&w=800&q=80',
  powerbank:
    'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80',
  jacket:
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
  tote:
    'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?auto=format&fit=crop&w=800&q=80',
  tablet:
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
  mouse:
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80',
  textbook:
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
  tumbler:
    'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80',
  duffel:
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a45?auto=format&fit=crop&w=800&q=80'
};

function withPhoto(doc, photoKey) {
  const url = ITEM_PHOTOS[photoKey] || ITEM_PHOTOS.backpack;
  return { ...doc, photoUrl: url, photos: [{ url, thumbUrl: url }] };
}

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/findly_campus');
await ensureDefaultMeta();

async function ensureUser({ name, email, password, role = 'user', department = '', phone = '' }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name,
      email,
      passwordHash: await hashPassword(password),
      role,
      department,
      phone,
      emailVerified: true
    });
  }
  return user;
}

const demo = await ensureUser({
  name: 'Demo Student',
  email: 'demo@campus.edu',
  password: 'Demo@123',
  department: 'Computer Science',
  phone: '+91 98765 43210'
});
const riya = await ensureUser({
  name: 'Riya Sharma',
  email: 'riya@campus.edu',
  password: 'Campus@123',
  department: 'Electronics & Comm.',
  phone: '+91 98111 22334'
});
const kabir = await ensureUser({
  name: 'Kabir Verma',
  email: 'kabir@campus.edu',
  password: 'Campus@123',
  department: 'Mechanical Engineering'
});
const ananya = await ensureUser({
  name: 'Ananya Patel',
  email: 'ananya@campus.edu',
  password: 'Campus@123',
  department: 'Design & Media'
});
const rohan = await ensureUser({
  name: 'Rohan Mehta',
  email: 'rohan@campus.edu',
  password: 'Campus@123',
  department: 'Management Studies'
});
const meera = await ensureUser({
  name: 'Meera Nair',
  email: 'meera@campus.edu',
  password: 'Campus@123',
  department: 'Biotechnology'
});
const security = await ensureUser({
  name: 'Campus Security',
  email: 'security@campus.edu',
  password: 'Security@123',
  role: 'security',
  department: 'Main Gate Security Desk'
});
await ensureUser({
  name: 'Findly Admin',
  email: 'admin@campus.edu',
  password: 'Admin@123',
  role: 'admin',
  department: 'Student Affairs'
});

const existingCount = await Item.countDocuments();
if (existingCount < 28) {
  await Promise.all([
    Item.deleteMany({}),
    Claim.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const inserted = await Item.insertMany([
    withPhoto(
      {
        type: 'lost',
        category: 'Bag',
        color: 'Black',
        brand: 'HP',
        zone: 'Library',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(1),
        title: 'Black laptop backpack with club sticker',
        description: 'HP laptop backpack with a blue bottle in the side mesh and coding club sticker on the front pocket.',
        reportedBy: demo._id
      },
      'backpack'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Bag',
        color: 'Black',
        brand: 'HP',
        zone: 'Academic Block',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Black backpack found near Lab 2',
        description: 'Black laptop backpack with HP logo, blue bottle and coding club sticker.',
        privateDetails: 'Has a spare USB-C cable and grey notebook inside the front zip.',
        reportedBy: riya._id
      },
      'backpack'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Electronics',
        color: 'White',
        zone: 'Cafeteria',
        dateFrom: daysAgo(3),
        dateTo: daysAgo(3),
        title: 'White wireless earbuds case',
        description: 'White earbuds charging case with a small scratch near the hinge.',
        reportedBy: kabir._id
      },
      'earbuds'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Electronics',
        color: 'White',
        zone: 'Library',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(1),
        title: 'Earbuds case found by the reading tables',
        description: 'Small white charging case with a noticeable scratch close to the hinge.',
        privateDetails: 'Only the left earbud is inside.',
        reportedBy: riya._id,
        custody: {
          state: 'at_security_desk',
          location: 'Library Desk Drawer 1',
          tagNumber: 'SEC-104',
          notes: 'Battery at 20%; kept in protective pouch.',
          receivedBy: security._id,
          receivedAt: daysAgo(1)
        }
      },
      'earbuds'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Electronics',
        color: 'Black',
        brand: 'Sony',
        zone: 'Library',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Matte black wireless headphones',
        description: 'Over-ear Sony headphones left at the 2nd floor silent study desk.',
        privateDetails: 'Small sticker on the inside of the right earcup.',
        reportedBy: ananya._id,
        status: 'claimed',
        claimedBy: demo._id,
        claimedAt: daysAgo(0)
      },
      'headphones'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Accessories',
        color: 'Silver',
        brand: 'Casio',
        zone: 'Sports Complex',
        dateFrom: daysAgo(18),
        dateTo: daysAgo(18),
        title: 'Silver analog wristwatch',
        description: 'Classic silver stainless-steel watch found near the locker benches.',
        privateDetails: 'Initials engraved lightly on the back case.',
        reportedBy: rohan._id,
        custody: {
          state: 'at_security_desk',
          location: 'Main Gate Locker B',
          tagNumber: 'SEC-089',
          notes: 'Held for 18+ days; awaiting owner.',
          receivedBy: security._id,
          receivedAt: daysAgo(18)
        }
      },
      'watch'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Accessories',
        color: 'Brown',
        zone: 'Cafeteria',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(2),
        title: 'Brown leather bifold wallet',
        description: 'Slim brown leather wallet lost near the coffee counter during lunch.',
        reportedBy: rohan._id
      },
      'wallet'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'ID / Cards',
        color: 'Blue',
        zone: 'Admin Block',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(2),
        title: 'Blue student ID card holder',
        description: 'Blue lanyard card holder with a university ID and metro card inside.',
        privateDetails: 'Student ID ends in 4821.',
        reportedBy: kabir._id,
        custody: {
          state: 'at_security_desk',
          location: 'Admin Desk Tray 2',
          tagNumber: 'SEC-108',
          receivedBy: security._id,
          receivedAt: daysAgo(2)
        }
      },
      'cardHolder'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Keys',
        color: 'Silver',
        zone: 'Main Gate',
        dateFrom: daysAgo(4),
        dateTo: daysAgo(3),
        title: 'Two silver keys with red keychain',
        description: 'Two hostel keys attached to a red keychain with a small football charm.',
        reportedBy: demo._id
      },
      'keys'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Bottle',
        color: 'Green',
        brand: 'Milton',
        zone: 'Sports Complex',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Green insulated steel bottle',
        description: 'Left on the basketball court bleachers after evening practice.',
        reportedBy: riya._id
      },
      'bottle'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Books',
        color: 'Blue',
        zone: 'Academic Block',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(2),
        title: 'Data Structures spiral notebook',
        description: 'Blue spiral notebook with handwritten algorithms notes and sticky tabs.',
        reportedBy: demo._id
      },
      'notebook'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Clothing',
        color: 'Grey',
        zone: 'Hostel A',
        dateFrom: daysAgo(3),
        dateTo: daysAgo(3),
        title: 'Heather grey pullover hoodie (Size M)',
        description: 'Left in the Hostel A common room study lounge.',
        reportedBy: meera._id
      },
      'hoodie'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Accessories',
        color: 'Black',
        brand: 'Ray-Ban',
        zone: 'Parking',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Black eyeglasses in hard case',
        description: 'Dropped near the two-wheeler parking shed around 5 PM.',
        reportedBy: ananya._id
      },
      'glasses'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Electronics',
        color: 'Black',
        brand: 'Casio',
        zone: 'Academic Block',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Scientific calculator (FX-991EX)',
        description: 'Found under row 4 in Lecture Hall 3 after the morning exam.',
        reportedBy: meera._id,
        custody: {
          state: 'at_security_desk',
          location: 'Academic Guard Desk',
          tagNumber: 'SEC-112',
          receivedBy: security._id,
          receivedAt: daysAgo(1)
        }
      },
      'calculator'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Other',
        color: 'Blue',
        zone: 'Main Gate',
        dateFrom: daysAgo(6),
        dateTo: daysAgo(6),
        title: 'Compact folding umbrella',
        description: 'Navy blue umbrella found at the Main Gate bus shelter.',
        reportedBy: kabir._id,
        status: 'returned',
        claimedBy: meera._id,
        closedAt: daysAgo(4),
        custody: { state: 'returned', location: 'Main Gate Booth' }
      },
      'umbrella'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Electronics',
        color: 'Silver',
        brand: 'Apple',
        zone: 'Library',
        dateFrom: daysAgo(5),
        dateTo: daysAgo(5),
        title: 'Silver laptop charger (USB-C 67W)',
        description: 'Left plugged in near the ground floor reading pods.',
        reportedBy: riya._id,
        status: 'returned',
        claimedBy: rohan._id,
        closedAt: daysAgo(3),
        custody: { state: 'returned' }
      },
      'laptop'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Electronics',
        color: 'Black',
        brand: 'Anker',
        zone: 'Library',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(0),
        title: 'Black 20000mAh power bank with short USB-C cable',
        description: 'Matte black Anker power bank left plugged into a floor socket near the 3rd floor group tables.',
        reportedBy: kabir._id
      },
      'powerbank'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Electronics',
        color: 'Black',
        brand: 'Anker',
        zone: 'Library',
        dateFrom: daysAgo(0),
        dateTo: daysAgo(0),
        title: 'Black Anker power bank found on 3rd floor',
        description: 'Found beside the group study table outlet with a short black USB-C cord attached.',
        privateDetails: 'Has a tiny white paint scuff on the bottom corner.',
        reportedBy: ananya._id,
        custody: {
          state: 'at_security_desk',
          location: 'Library Desk Drawer 2',
          tagNumber: 'SEC-115',
          receivedBy: security._id,
          receivedAt: daysAgo(0)
        }
      },
      'powerbank'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Clothing',
        color: 'Black',
        zone: 'Hostel B',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(2),
        title: 'Black faux-leather biker jacket',
        description: 'Left on a chair outside the Hostel B mess hall after dinner.',
        reportedBy: rohan._id
      },
      'jacket'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Bag',
        color: 'White',
        zone: 'Cafeteria',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Canvas tote bag with sketchbook',
        description: 'Off-white canvas tote found near the outdoor cafeteria benches.',
        privateDetails: 'Contains a spiral A4 sketchbook and two fineliner pens.',
        reportedBy: meera._id
      },
      'tote'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Electronics',
        color: 'Grey',
        brand: 'Apple',
        zone: 'Academic Block',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Space grey iPad Air in navy folio case',
        description: 'Left in Seminar Room 204 after the afternoon guest lecture.',
        reportedBy: riya._id
      },
      'tablet'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Electronics',
        color: 'Black',
        brand: 'Logitech',
        zone: 'Academic Block',
        dateFrom: daysAgo(3),
        dateTo: daysAgo(3),
        title: 'Wireless ergonomic mouse (Logitech)',
        description: 'Found on desk 12 in Computer Lab 1; USB receiver is tucked inside the battery bay.',
        reportedBy: demo._id
      },
      'mouse'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Books',
        color: 'Red',
        zone: 'Hostel A',
        dateFrom: daysAgo(5),
        dateTo: daysAgo(4),
        title: 'Operating Systems textbook (Dinosaur cover)',
        description: 'Hardcover textbook with yellow highlighter marks and my name on the inside cover.',
        reportedBy: ananya._id
      },
      'textbook'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Bottle',
        color: 'Black',
        zone: 'Admin Block',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(2),
        title: 'Matte black insulated coffee tumbler',
        description: 'Found on the waiting bench outside the Registrar office.',
        reportedBy: kabir._id
      },
      'tumbler'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Bag',
        color: 'Blue',
        brand: 'Nike',
        zone: 'Sports Complex',
        dateFrom: daysAgo(3),
        dateTo: daysAgo(3),
        title: 'Navy Nike gym duffel bag',
        description: 'Contains badminton racket cover, towel, and wrist wraps. Left near court 2.',
        reportedBy: rohan._id
      },
      'duffel'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Keys',
        color: 'Silver',
        zone: 'Hostel B',
        dateFrom: daysAgo(0),
        dateTo: daysAgo(0),
        title: 'Hostel B room key with brass tag',
        description: 'Single silver Yale key attached to a round brass tag found by the bicycle stand.',
        privateDetails: 'Tag is stamped with room number 314.',
        reportedBy: meera._id,
        custody: {
          state: 'at_security_desk',
          location: 'Hostel B Guard Post',
          tagNumber: 'SEC-119',
          receivedBy: security._id,
          receivedAt: daysAgo(0)
        }
      },
      'keys'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'ID / Cards',
        color: 'Blue',
        zone: 'Parking',
        dateFrom: daysAgo(2),
        dateTo: daysAgo(2),
        title: 'Campus bus pass & metro smart card',
        description: 'Dropped near the EV shuttle stop at the main parking lot.',
        reportedBy: meera._id
      },
      'cardHolder'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Accessories',
        color: 'Black',
        brand: 'Ray-Ban',
        zone: 'Parking',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Black eyeglasses in hard shell case',
        description: 'Picked up near the two-wheeler parking exit lane.',
        privateDetails: 'Microfiber cloth inside says VisionCare.',
        reportedBy: demo._id
      },
      'glasses'
    ),
    withPhoto(
      {
        type: 'lost',
        category: 'Clothing',
        color: 'White',
        zone: 'Academic Block',
        dateFrom: daysAgo(4),
        dateTo: daysAgo(4),
        title: 'White chemistry lab coat (Size L)',
        description: 'Left on the coat hook outside Chemistry Lab 2 after the 4 PM practical.',
        reportedBy: kabir._id
      },
      'hoodie'
    ),
    withPhoto(
      {
        type: 'found',
        category: 'Books',
        color: 'Blue',
        zone: 'Academic Block',
        dateFrom: daysAgo(1),
        dateTo: daysAgo(1),
        title: 'Blue spiral notebook with algorithms notes',
        description: 'Found in Lecture Hall 1 front row; has colorful sticky tabs along the side.',
        privateDetails: 'First page has a timetable written in black ink.',
        reportedBy: riya._id
      },
      'notebook'
    )
  ]);

  const headphonesItem = inserted.find(i => i.title.includes('Sony') || i.title.includes('headphones'));
  const bottleItem = inserted.find(i => i.title.includes('Green insulated'));

  if (headphonesItem) {
    const activeClaim = await Claim.create({
      item: headphonesItem._id,
      claimant: demo._id,
      status: 'proof_submitted',
      note: 'I left these on the 2nd floor silent desk yesterday afternoon. There is a tiny yellow lightning sticker inside the right earcup.',
      createdAt: daysAgo(0)
    });

    await Message.insertMany([
      {
        claim: activeClaim._id,
        sender: demo._id,
        body: 'Hi Ananya! I think these are my Sony headphones — I forgot them near the window desk.',
        readBy: [demo._id, ananya._id],
        createdAt: new Date(Date.now() - 45 * 60000)
      },
      {
        claim: activeClaim._id,
        sender: ananya._id,
        body: 'Hey! Can you confirm what color the small sticker inside the right earcup is?',
        readBy: [ananya._id, demo._id],
        createdAt: new Date(Date.now() - 30 * 60000)
      },
      {
        claim: activeClaim._id,
        sender: demo._id,
        body: 'It is a small yellow lightning bolt sticker from the tech fest!',
        readBy: [demo._id],
        createdAt: new Date(Date.now() - 10 * 60000)
      }
    ]);
  }

  if (bottleItem) {
    const code = '482915';
    await Claim.create({
      item: bottleItem._id,
      claimant: kabir._id,
      status: 'approved',
      note: 'My Milton bottle has a small dent near the base.',
      decidedBy: riya._id,
      decidedAt: daysAgo(0),
      handoverCode: code,
      handoverCodeHash: hashToken(code)
    });
  }

  await User.updateOne(
    { _id: demo._id },
    {
      $set: {
        savedItems: bottleItem ? [bottleItem._id] : [],
        savedAlerts: [
          { query: 'keys', type: 'found', category: 'Keys', zone: 'Main Gate' },
          { query: 'notebook', type: 'found', category: 'Books', zone: 'all' }
        ]
      }
    }
  );

  await rematchAll();
  await Notification.insertMany([
    {
      user: demo._id,
      type: 'message',
      title: 'New message on “Matte black wireless headphones”',
      body: 'Ananya Patel: Hey! Can you confirm what color the small sticker inside the right earcup is?',
      link: '/app/claims'
    },
    {
      user: demo._id,
      type: 'system',
      title: 'Welcome to Findly Campus',
      body: 'Your smart matches, search alerts, and claim chats update here in real time.',
      link: '/app/matches'
    }
  ]);
}

console.log('Seed complete:');
console.log('  Student:  demo@campus.edu / Demo@123 (and riya, kabir, ananya, rohan, meera @campus.edu / Campus@123)');
console.log('  Security: security@campus.edu / Security@123');
console.log('  Admin:    admin@campus.edu / Admin@123');
await mongoose.disconnect();
