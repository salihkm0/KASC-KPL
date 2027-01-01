import mongoose from 'mongoose';

const auctionPlayerSchema = new mongoose.Schema(
  {
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    fullName: { type: String, required: true, trim: true },
    photo: { type: String, default: '' },
    position: {
      type: String,
      enum: ['GK', 'DEF', 'MID', 'FWD'],
      default: 'MID',
    },
    age: { type: Number },
    category: {
      type: String,
      enum: ['Marquee', 'Icon', 'Category A', 'Category B', 'Uncapped'],
      default: 'Category A',
    },
    basePrice: { type: Number, required: true, default: 5000, min: 0 },
    soldPrice: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['Upcoming', 'Live', 'Sold', 'Unsold'],
      default: 'Upcoming',
      index: true,
    },
    soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AuctionTeam', default: null },
    order: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export default mongoose.model('AuctionPlayer', auctionPlayerSchema);
