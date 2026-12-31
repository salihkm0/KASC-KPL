import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    shortName: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 5 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logo: { type: String, default: '' },
    primaryColor: { type: String, default: '#A3E635' },
    description: { type: String, default: '' },
    coach: { type: String, default: '' },
    captain: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    foundedYear: { type: Number },
    homeGround: { type: String, default: 'Kalarandi Municipal Stadium' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Team', teamSchema);
