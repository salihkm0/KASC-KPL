import mongoose from 'mongoose';

const auctionTeamSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true, unique: true },
    totalPurse: { type: Number, required: true, default: 2000000, min: 0 },
    spent: { type: Number, default: 0, min: 0 },
    maxPlayers: { type: Number, required: true, default: 7, min: 1 },
    managerName: { type: String, default: '' },
    managerPin: { type: String, default: '1234', select: false },
  },
  { timestamps: true }
);

export default mongoose.model('AuctionTeam', auctionTeamSchema);
