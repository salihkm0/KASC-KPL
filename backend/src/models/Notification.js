import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['match_reminder', 'announcement', 'live_alert', 'result'], default: 'announcement' },
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
