import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

let io = null;

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) out[key] = val;
  }
  return out;
}

export function initSocket(httpServer) {
  const allowedOrigins = env.CLIENT_ORIGIN.split(',')
    .map(o => o.trim())
    .filter(Boolean);

  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true
    }
  });

  io.use((socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie);
      const token = cookies.findly_token;
      if (!token) return next(new Error('Unauthorized'));
      const payload = jwt.verify(token, env.JWT_SECRET);
      socket.userId = payload.sub;
      socket.userRole = payload.role || 'user';
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', socket => {
    socket.join(`user:${socket.userId}`);
    if (socket.userRole) {
      socket.join(`role:${socket.userRole}`);
    }

    socket.on('claim:join', claimId => {
      if (claimId) socket.join(`claim:${String(claimId)}`);
    });

    socket.on('claim:leave', claimId => {
      if (claimId) socket.leave(`claim:${String(claimId)}`);
    });

    socket.on('claim:typing', payload => {
      if (!payload?.claimId) return;
      socket.to(`claim:${String(payload.claimId)}`).emit('claim:typing', {
        claimId: String(payload.claimId),
        userId: String(socket.userId),
        name: String(payload.name || 'Someone'),
        isTyping: Boolean(payload.isTyping)
      });
    });
  });

  return io;
}

export function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit(event, payload);
}

export function emitToClaimParticipants(claim, event, payload) {
  if (!io || !claim) return;
  const claimantId = claim.claimant?._id || claim.claimant;
  const ownerId = claim.item?.reportedBy?._id || claim.item?.reportedBy;
  const rooms = new Set(['role:security', 'role:admin']);
  if (claimantId) rooms.add(`user:${String(claimantId)}`);
  if (ownerId) rooms.add(`user:${String(ownerId)}`);
  for (const room of rooms) {
    io.to(room).emit(event, payload);
  }
}
