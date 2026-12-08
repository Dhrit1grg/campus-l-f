import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .default('mongodb://127.0.0.1:27017/findly_campus'),
  JWT_SECRET: z
    .string()
    .min(24, 'JWT_SECRET must be at least 24 characters long')
    .refine(val => !val.includes('replace-with'), {
      message: 'JWT_SECRET must be replaced with a real random secret'
    }),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  ALLOWED_EMAIL_DOMAINS: z.string().default(''),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default('Findly Campus <no-reply@findly.campus.edu>')
});

function loadEnv() {
  const raw = { ...process.env };
  if (raw.NODE_ENV === 'test') {
    raw.JWT_SECRET = raw.JWT_SECRET || 'test-only-jwt-secret-key-at-least-32-chars';
    raw.LOG_LEVEL = raw.LOG_LEVEL || 'silent';
  }

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map(issue => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Invalid environment configuration:\n${issues}\nCheck server/.env against server/.env.example.`
    );
  }
  return Object.freeze(parsed.data);
}

export const env = loadEnv();
