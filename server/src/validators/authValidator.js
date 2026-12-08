import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter a name between 2 and 80 characters.')
    .max(80, 'Enter a name between 2 and 80 characters.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
    .regex(/[A-Z]/, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
    .regex(/[a-z]/, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
    .regex(/[0-9]/, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Email is required.'),
  password: z.string().min(1, 'Password is required.')
});
