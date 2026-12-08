import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import { env } from '../config/env.js';
import { ApiError } from '../middleware/errorHandler.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function safeUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

function setSession(res, user) {
  const token = jwt.sign({ sub: String(user._id) }, env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('findly_token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: WEEK_MS,
    path: '/'
  });
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'An account already exists for this email.');
  }
  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash });
  setSession(res, user);
  return res.status(201).json({ user: safeUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  setSession(res, user);
  return res.json({ user: safeUser(user) });
}

export async function me(req, res) {
  const user = await User.findById(req.userId).select('name email');
  if (!user) {
    throw new ApiError(401, 'ACCOUNT_NOT_FOUND', 'Account not found. Please sign in again.');
  }
  return res.json({ user: safeUser(user) });
}

export function logout(_req, res) {
  res.clearCookie('findly_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/'
  });
  return res.json({ message: 'Signed out.' });
}
