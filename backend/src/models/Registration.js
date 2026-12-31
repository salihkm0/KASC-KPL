import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['team', 'player', 'volunteer'], required: true, index: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    // Common
    applicantName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    // Team specific
    teamName: { type: String, trim: true },
    teamShortName: { type: String, trim: true, uppercase: true },
    coachName: { type: String, trim: true },
    // Player specific
    dateOfBirth: { type: Date },
    preferredTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    position: { type: String, enum: ['GK', 'DEF', 'MID', 'FWD', ''] },
    jerseyNumber: { type: Number },
    photo: { type: String, default: '' },
    address: { type: String, default: '' },
    // Volunteer specific
    volunteerRole: { type: String, trim: true },
    availability: { type: String, trim: true },
    notes: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Registration', registrationSchema);
