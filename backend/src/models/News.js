import mongoose from 'mongoose';

const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, required: true },
    content: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'Tournament Announcement',
        'Match Preview',
        'Match Report',
        'Team Announcement',
        'Important Notice',
        'Sponsor Announcement',
      ],
      default: 'Tournament Announcement',
    },
    image: { type: String, default: '' },
    status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },
    isFeatured: { type: Boolean, default: false },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('News', newsSchema);
