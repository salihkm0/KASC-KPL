import mongoose from 'mongoose';

const auctionBidSchema = new mongoose.Schema(
  {
    auctionPlayer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuctionPlayer',
      required: true,
      index: true,
    },
    auctionTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuctionTeam',
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    placedBy: {
      type: String,
      enum: ['auctioneer', 'manager'],
      default: 'auctioneer',
    },
  },
  { timestamps: true }
);

export default mongoose.model('AuctionBid', auctionBidSchema);
