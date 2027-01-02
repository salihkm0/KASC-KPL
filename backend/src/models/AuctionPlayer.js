import mongoose from 'mongoose';

const auctionPlayerSchema = new mongoose.Schema(
  {
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    fullName: { type: String, required: true, trim: true },
    photo: { type: String, default: '' },
    position: {
      type: String,
      enum: [
        'GK',
        'DEF', 'CB', 'LB', 'RB', 'LWB', 'RWB',
        'MID', 'DMF', 'CMF', 'AMF', 'LMF', 'RMF', 'CDM', 'CM', 'CAM', 'LM', 'RM',
        'FWD', 'CF', 'SS', 'ST', 'LWF', 'RWF', 'LW', 'RW',
      ],
      default: 'MID',
    },
    age: { type: Number },
    category: {
      type: String,
      trim: true,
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
    ratings: {
      ovr: { type: Number, default: 80, min: 1, max: 99 },
      pac: { type: Number, default: 78, min: 1, max: 99 },
      sho: { type: Number, default: 75, min: 1, max: 99 },
      pas: { type: Number, default: 77, min: 1, max: 99 },
      dri: { type: Number, default: 76, min: 1, max: 99 },
      def: { type: Number, default: 72, min: 1, max: 99 },
      phy: { type: Number, default: 79, min: 1, max: 99 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('AuctionPlayer', auctionPlayerSchema);
