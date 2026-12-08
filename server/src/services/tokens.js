import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_MS = 7 * 24 * 60 * 60 * 1000;

export function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role || 'user', type: 'access' },
    env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

export function createRefreshToken() {
  return randomBytes(48).toString('hex');
}

export function signActionToken(userId, purpose, expiresIn) {
  return jwt.sign(
    { sub: String(userId), purpose, jti: randomUUID() },
    env.JWT_SECRET,
    { expiresIn }
  );
}

export function verifyActionToken(token, expectedPurpose) {
  const payload = jwt.verify(token, env.JWT_SECRET);
  if (payload.purpose !== expectedPurpose) {
    throw new Error('Invalid token purpose');
  }
  return payload;
}
