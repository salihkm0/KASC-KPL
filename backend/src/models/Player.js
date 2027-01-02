import mongoose from 'mongoose';

const playerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    photo: { type: String, default: '' },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    jerseyNumber: { type: Number, required: true, min: 1, max: 99 },
    position: {
      type: String,
      enum: [
        'GK',
        'DEF', 'CB', 'LB', 'RB', 'LWB', 'RWB',
        'MID', 'DMF', 'CMF', 'AMF', 'LMF', 'RMF', 'CDM', 'CM', 'CAM', 'LM', 'RM',
        'FWD', 'CF', 'SS', 'ST', 'LWF', 'RWF', 'LW', 'RW',
      ],
      required: true,
    },
    dateOfBirth: { type: Date },
    age: { type: Number, min: 14, max: 60 },
    nationality: { type: String, default: 'India' },
    isCaptain: { type: Boolean, default: false },
    isViceCaptain: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    ratings: {
      ovr: { type: Number, default: 80, min: 1, max: 99 },
      pac: { type: Number, default: 78, min: 1, max: 99 },
      sho: { type: Number, default: 75, min: 1, max: 99 },
      pas: { type: Number, default: 77, min: 1, max: 99 },
      dri: { type: Number, default: 76, min: 1, max: 99 },
      def: { type: Number, default: 72, min: 1, max: 99 },
      phy: { type: Number, default: 79, min: 1, max: 99 },
    },
    // Private fields: never returned in public APIs
    phone: { type: String, trim: true, select: false },
    address: { type: String, trim: true, select: false },
  },
  { timestamps: true }
);

// Prevent duplicate jersey numbers within the same team
playerSchema.index({ team: 1, jerseyNumber: 1 }, { unique: true });

export default mongoose.model('Player', playerSchema);
