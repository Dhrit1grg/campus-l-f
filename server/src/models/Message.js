import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    claim: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, trim: true, maxlength: 1000, default: '' },
    attachments: {
      type: [{ url: String, thumbUrl: String }],
      default: []
    },
    readBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] }
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);
