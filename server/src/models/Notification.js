import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'match_found',
        'claim_received',
        'claim_approved',
        'claim_rejected',
        'handover_done',
        'item_expiring',
        'message',
        'announcement',
        'system'
      ],
      required: true
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 400 },
    link: { type: String, default: '/app/notifications' },
    readAt: { type: Date, default: null, index: true }
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
