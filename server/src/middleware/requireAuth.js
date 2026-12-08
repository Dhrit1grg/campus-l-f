import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './errorHandler.js';

export function requireAuth(req, res, next) {
  const token =
    req.cookies?.findly_token || req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.userId = payload.sub;
    req.userRole = payload.role || 'user';
    return next();
  } catch {
    res.clearCookie('findly_token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/'
    });
    return next(new ApiError(401, 'SESSION_EXPIRED', 'Your session expired. Please sign in again.'));
  }
}
