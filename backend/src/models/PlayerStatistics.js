import mongoose from 'mongoose';

const playerStatisticsSchema = new mongoose.Schema(
  {
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true, unique: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    appearances: { type: Number, default: 0 },
    goals: { type: Number, default: 0 },
    assists: { type: Number, default: 0 },
    yellowCards: { type: Number, default: 0 },
    redCards: { type: Number, default: 0 },
    cleanSheets: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('PlayerStatistics', playerStatisticsSchema);
