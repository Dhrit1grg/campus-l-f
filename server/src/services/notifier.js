import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendMail } from './mailer.js';
import { emitToUser } from './socket.js';

export async function notifyUser({
  userId,
  type = 'system',
  title,
  body,
  link = '/app/notifications',
  sendEmail = true
}) {
  if (!userId) return null;
  const user = await User.findById(userId).select('name email notificationPrefs status').lean();
  if (!user || user.status === 'suspended') return null;

  const prefs = user.notificationPrefs || { email: true, inApp: true, digest: false };
  let created = null;

  if (prefs.inApp !== false) {
    created = await Notification.create({ user: user._id, type, title, body, link });
    emitToUser(user._id, 'notification:new', { notification: created });
  }

  if (sendEmail && prefs.email !== false && user.email) {
    await sendMail({
      to: user.email,
      subject: `Findly Campus: ${title}`,
      text: `${body}\n\nOpen: ${link}`,
      html: `<div style="font-family:sans-serif;max-width:520px"><h3>${title}</h3><p>${body}</p></div>`
    }).catch(() => {});
  }

  return created;
}
