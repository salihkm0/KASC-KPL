import mongoose from 'mongoose';

const sponsorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    logo: { type: String, default: '' },
    website: { type: String, default: '' },
    category: {
      type: String,
      enum: ['Title Sponsor', 'Principal Partner', 'Official Partner', 'Kit Partner', 'Media Partner', 'Community Supporter'],
      default: 'Official Partner',
    },
    displayOrder: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Sponsor', sponsorSchema);
