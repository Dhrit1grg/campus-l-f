import { Router } from 'express';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();
const WEEK = 7 * 24 * 60 * 60 * 1000;

function safeUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

function setSession(res, user) {
  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('findly_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: WEEK,
    path: '/'
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2 || name.length > 80) return res.status(400).json({ message: 'Enter a name between 2 and 80 characters.' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      return res.status(400).json({ message: 'Password must be 8+ characters with uppercase, lowercase, and a number.' });
    }
    if (await User.exists({ email })) return res.status(409).json({ message: 'An account already exists for this email.' });
    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    setSession(res, user);
    return res.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'An account already exists for this email.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    setSession(res, user);
    return res.json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('name email');
    if (!user) return res.status(401).json({ message: 'Account not found. Please sign in again.' });
    res.json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

router.post('/logout', (req, res) => {
  res.clearCookie('findly_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
  res.json({ message: 'Signed out.' });
});

export default router;
