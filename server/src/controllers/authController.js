import mongoose from 'mongoose';
import User from '../models/User.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import { env } from '../config/env.js';
import { ApiError } from '../middleware/errorHandler.js';
import {
  REFRESH_TOKEN_MS,
  createRefreshToken,
  hashToken,
  signAccessToken,
  signActionToken,
  verifyActionToken
} from '../services/tokens.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/mailer.js';

const ACCESS_COOKIE_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export function safeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    emailVerified: Boolean(user.emailVerified),
    avatarUrl: user.avatarUrl || '',
    phone: user.phone || '',
    department: user.department || '',
    notificationPrefs: user.notificationPrefs || { email: true, inApp: true, digest: false },
    status: user.status || 'active',
    createdAt: user.createdAt
  };
}

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
    path: '/'
  };
}

export function clearSessionCookies(res) {
  const opts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/'
  };
  res.clearCookie('findly_token', opts);
  res.clearCookie('findly_refresh', opts);
}

async function issueSession(res, user) {
  const accessToken = signAccessToken(user);
  const rawSecret = createRefreshToken();
  const refreshToken = `${user._id}.${rawSecret}`;
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_MS);

  const existing = (user.refreshTokens || []).filter(t => t.expiresAt > new Date()).slice(-4);
  existing.push({ tokenHash, expiresAt });
  user.refreshTokens = existing;
  await user.save();

  res.cookie('findly_token', accessToken, cookieOptions(ACCESS_COOKIE_MS));
  res.cookie('findly_refresh', refreshToken, cookieOptions(REFRESH_TOKEN_MS));
}

function checkAllowedDomain(email) {
  if (!env.ALLOWED_EMAIL_DOMAINS.trim()) return;
  const allowed = env.ALLOWED_EMAIL_DOMAINS.split(',')
    .map(d => d.trim().toLowerCase())
    .filter(Boolean);
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain || !allowed.includes(domain)) {
    throw new ApiError(
      400,
      'EMAIL_DOMAIN_NOT_ALLOWED',
      `Please use an allowed campus email domain (${allowed.join(', ')}).`
    );
  }
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  checkAllowedDomain(email);

  if (await User.exists({ email })) {
    throw new ApiError(409, 'EMAIL_EXISTS', 'An account already exists for this email.');
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash, emailVerified: false });
  await issueSession(res, user);

  const verifyToken = signActionToken(user._id, 'verify_email', '24h');
  await sendVerificationEmail(user, verifyToken);

  return res.status(201).json({ user: safeUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select(
    '+passwordHash +failedLoginAttempts +lockUntil +refreshTokens +phone'
  );

  if (user && user.lockUntil && user.lockUntil > new Date()) {
    throw new ApiError(
      429,
      'ACCOUNT_LOCKED',
      'Too many failed sign-in attempts. Please wait 15 minutes and try again.'
    );
  }

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    if (user) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCKOUT_MS);
      }
      await user.save();
    }
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account has been suspended.');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  await issueSession(res, user);

  return res.json({ user: safeUser(user) });
}

export async function refresh(req, res) {
  const raw = req.cookies?.findly_refresh;
  if (!raw || !raw.includes('.')) {
    clearSessionCookies(res);
    throw new ApiError(401, 'INVALID_REFRESH', 'Please sign in again.');
  }

  const [userId] = raw.split('.');
  if (!mongoose.isValidObjectId(userId)) {
    clearSessionCookies(res);
    throw new ApiError(401, 'INVALID_REFRESH', 'Please sign in again.');
  }
  const user = await User.findById(userId).select('+refreshTokens +phone');
  if (!user || user.status === 'suspended') {
    clearSessionCookies(res);
    throw new ApiError(401, 'INVALID_REFRESH', 'Please sign in again.');
  }

  const tokenHash = hashToken(raw);
  const idx = (user.refreshTokens || []).findIndex(
    t => t.tokenHash === tokenHash && t.expiresAt > new Date()
  );

  if (idx === -1) {
    // Reuse detection: revoke all refresh tokens for this user
    user.refreshTokens = [];
    await user.save();
    clearSessionCookies(res);
    throw new ApiError(401, 'REFRESH_REUSE_DETECTED', 'Session expired. Please sign in again.');
  }

  user.refreshTokens.splice(idx, 1);
  await issueSession(res, user);
  return res.json({ user: safeUser(user) });
}

export async function verifyEmail(req, res) {
  let payload;
  try {
    payload = verifyActionToken(req.body.token, 'verify_email');
  } catch {
    throw new ApiError(400, 'INVALID_TOKEN', 'Verification link is invalid or has expired.');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');
  }

  if (!user.emailVerified) {
    user.emailVerified = true;
    await user.save();
  }

  return res.json({ message: 'Email verified successfully.', user: safeUser(user) });
}

export async function resendVerification(req, res) {
  const user = await User.findById(req.userId);
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');
  }
  if (user.emailVerified) {
    return res.json({ message: 'Your email is already verified.' });
  }
  const token = signActionToken(user._id, 'verify_email', '24h');
  await sendVerificationEmail(user, token);
  return res.json({ message: 'Verification email sent.' });
}

export async function forgotPassword(req, res) {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (user && user.status === 'active') {
    const token = signActionToken(user._id, 'reset_password', '1h');
    await sendPasswordResetEmail(user, token);
  }
  return res.json({
    message: 'If an account exists for that email, a password reset link has been sent.'
  });
}

export async function resetPassword(req, res) {
  let payload;
  try {
    payload = verifyActionToken(req.body.token, 'reset_password');
  } catch {
    throw new ApiError(400, 'INVALID_TOKEN', 'Reset link is invalid or has expired.');
  }

  const user = await User.findById(payload.sub).select('+usedResetJtis +refreshTokens');
  if (!user) {
    throw new ApiError(404, 'USER_NOT_FOUND', 'Account not found.');
  }
  if ((user.usedResetJtis || []).includes(payload.jti)) {
    throw new ApiError(400, 'TOKEN_ALREADY_USED', 'This reset link has already been used.');
  }

  user.passwordHash = await hashPassword(req.body.password);
  user.usedResetJtis = [...(user.usedResetJtis || []).slice(-9), payload.jti];
  user.refreshTokens = [];
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  return res.json({ message: 'Password updated. You can now sign in.' });
}

export async function me(req, res) {
  const user = await User.findById(req.userId).select('+phone');
  if (!user) {
    throw new ApiError(401, 'ACCOUNT_NOT_FOUND', 'Account not found. Please sign in again.');
  }
  return res.json({ user: safeUser(user) });
}

export async function logout(req, res) {
  const raw = req.cookies?.findly_refresh;
  if (raw && raw.includes('.')) {
    const [userId] = raw.split('.');
    const tokenHash = hashToken(raw);
    await User.updateOne({ _id: userId }, { $pull: { refreshTokens: { tokenHash } } }).catch(
      () => {}
    );
  }
  clearSessionCookies(res);
  return res.json({ message: 'Signed out.' });
}
