import { z } from 'zod';

const strongPassword = z
  .string()
  .min(8, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
  .regex(/[A-Z]/, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
  .regex(/[a-z]/, 'Password must be 8+ characters with uppercase, lowercase, and a number.')
  .regex(/[0-9]/, 'Password must be 8+ characters with uppercase, lowercase, and a number.');

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter a name between 2 and 80 characters.')
    .max(80, 'Enter a name between 2 and 80 characters.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: strongPassword
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Email is required.'),
  password: z.string().min(1, 'Password is required.')
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required.')
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.')
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required.'),
  password: strongPassword
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: strongPassword
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter a name between 2 and 80 characters.')
    .max(80, 'Enter a name between 2 and 80 characters.')
    .optional(),
  avatarUrl: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(24).optional(),
  department: z.string().trim().max(80).optional(),
  notificationPrefs: z
    .object({
      email: z.boolean(),
      inApp: z.boolean(),
      digest: z.boolean()
    })
    .partial()
    .optional()
});
