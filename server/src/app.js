import express from 'express';
import cookieParser from 'cookie-parser';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import itemRoutes from './routes/items.js';

const app = express();
const here = dirname(fileURLToPath(import.meta.url));
const uploadDir = resolve(here, '../uploads');
const clientDist = resolve(here, '../../client/dist');

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/uploads', express.static(uploadDir, { fallthrough: false, maxAge: '1d' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);

app.use((error, _req, res, _next) => {
  if (error.name === 'MulterError') return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller.' : 'Photo upload was not accepted.' });
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid report ID.' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
  if (error.message === 'Photo must be JPG, PNG, or WebP.') return res.status(400).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

// In production the API can serve the built React app from the same origin.
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (_req, res, next) => {
  res.sendFile(resolve(clientDist, 'index.html'), error => error && next());
});

export default app;
