import User from '../models/User.js';
import { ApiError } from './errorHandler.js';

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.userId) {
      return next(new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
    }
    if (!roles.includes(req.userRole)) {
      return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission for this action.'));
    }
    return next();
  };
}

export async function requireVerified(req, _res, next) {
  if (!req.userId) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
  }
  const user = await User.findById(req.userId).select('status');
  if (!user || user.status === 'suspended') {
    return next(new ApiError(403, 'ACCOUNT_SUSPENDED', 'Your account is not active.'));
  }
  return next();
}
