import mongoose from 'mongoose';

const auctionSettingsSchema = new mongoose.Schema(
  {
    title: { type: String, default: 'KPL Season 04 Player Auction' },
    currencySymbol: { type: String, default: '₹' },
    defaultPurse: { type: Number, default: 2000000, min: 1000 },
    maxSquadSize: { type: Number, default: 7, min: 1, max: 30 },
    defaultBasePrice: { type: Number, default: 5000, min: 0 },
    categories: {
      type: [
        {
          name: { type: String, required: true, trim: true },
          basePrice: { type: Number, required: true, min: 0 },
          maxBid: { type: Number, default: 0, min: 0 },
          maxPlayersPerTeam: { type: Number, default: 0, min: 0 },
          sortOrder: { type: Number, default: 1 },
        },
      ],
      default: [
        { name: 'Category A', basePrice: 7000, maxBid: 0, maxPlayersPerTeam: 0, sortOrder: 1 },
        { name: 'Category B', basePrice: 5000, maxBid: 0, maxPlayersPerTeam: 0, sortOrder: 2 },
        { name: 'Uncapped', basePrice: 3000, maxBid: 0, maxPlayersPerTeam: 0, sortOrder: 3 },
        { name: 'Marquee', basePrice: 15000, maxBid: 0, maxPlayersPerTeam: 0, sortOrder: 4 },
        { name: 'Icon', basePrice: 10000, maxBid: 0, maxPlayersPerTeam: 0, sortOrder: 5 },
      ],
    },
    bidIncrements: { type: [Number], default: [25000, 50000, 100000] },
    bidTiers: {
      type: [
        {
          upTo: { type: Number, default: 0, min: 0 },
          increment: { type: Number, required: true, min: 1 },
        },
      ],
      default: [
        { upTo: 500000, increment: 25000 },
        { upTo: 1000000, increment: 50000 },
        { upTo: 0, increment: 100000 },
      ],
    },
    timerSeconds: { type: Number, default: 30, min: 0, max: 300 },
    managerDashboardConfig: {
      allowManagerBidding: { type: Boolean, default: false },
      showRemainingPurse: { type: Boolean, default: true },
      showMaxBidAllowed: { type: Boolean, default: true },
      showLivePlayerDetails: { type: Boolean, default: true },
      showBoughtPlayers: { type: Boolean, default: true },
      showOtherTeamsPurse: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: ['Idle', 'Live', 'Paused', 'Completed'],
      default: 'Idle',
    },
    currentPlayer: { type: mongoose.Schema.Types.ObjectId, ref: 'AuctionPlayer', default: null },
    currentBid: { type: Number, default: 0 },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'AuctionTeam', default: null },
    bidEndsAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('AuctionSettings', auctionSettingsSchema);
