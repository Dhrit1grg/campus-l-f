import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const sentOutbox = [];

let transporter = null;
if (env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined
  });
}

export function getTestOutbox() {
  return sentOutbox;
}

export function clearTestOutbox() {
  sentOutbox.length = 0;
}

export async function sendMail({ to, subject, html, text }) {
  const message = { from: env.MAIL_FROM, to, subject, html, text };
  if (env.NODE_ENV === 'test') {
    sentOutbox.push(message);
    return { mocked: true };
  }
  if (!transporter) {
    logger.info({ to, subject, text }, 'Mailer (dev console)');
    return { logged: true };
  }
  return transporter.sendMail(message);
}

export async function sendVerificationEmail(user, token) {
  const link = `${env.CLIENT_ORIGIN.split(',')[0]}/verify-email?token=${encodeURIComponent(token)}`;
  return sendMail({
    to: user.email,
    subject: 'Verify your Findly Campus email',
    text: `Hi ${user.name}, verify your Findly Campus account here: ${link}`,
    html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto">
      <h2>Verify your Findly Campus email</h2>
      <p>Hi ${user.name},</p>
      <p>Click the button below to verify your email address. This link expires in 24 hours.</p>
      <p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:8px">Verify email</a></p>
    </div>`
  });
}

export async function sendPasswordResetEmail(user, token) {
  const link = `${env.CLIENT_ORIGIN.split(',')[0]}/reset-password?token=${encodeURIComponent(token)}`;
  return sendMail({
    to: user.email,
    subject: 'Reset your Findly Campus password',
    text: `Hi ${user.name}, reset your password here (valid for 1 hour): ${link}`,
    html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto">
      <h2>Reset your password</h2>
      <p>Hi ${user.name},</p>
      <p>Use the link below to set a new password. This link expires in 1 hour and can only be used once.</p>
      <p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:8px">Reset password</a></p>
    </div>`
  });
}
