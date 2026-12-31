import mongoose from 'mongoose';

const tournamentSettingsSchema = new mongoose.Schema(
  {
    tournamentName: { type: String, default: 'Kalarandi Premier League' },
    shortName: { type: String, default: 'KPL' },
    season: { type: String, default: 'Season 04' },
    tagline: { type: String, default: 'KASC Kalarandi Present KPL Season 04' },
    logo: { type: String, default: '/uploads/logos/kasc.jpg' },
    bannerImage: { type: String, default: '' },
    startDate: { type: Date, default: () => new Date('2027-01-15T16:00:00Z') },
    endDate: { type: Date, default: () => new Date('2027-02-28T20:00:00Z') },
    numberOfTeams: { type: Number, default: 8 },
    format: { type: String, default: 'League + Knockout' },
    pointsForWin: { type: Number, default: 3 },
    pointsForDraw: { type: Number, default: 1 },
    pointsForLoss: { type: Number, default: 0 },
    matchDuration: { type: Number, default: 18 },
    defaultVenue: { type: String, default: 'FIFO Turf, Veettukad' },
    registrationEnabled: { type: Boolean, default: true },
    contactEmail: { type: String, default: 'contact@kplfootball.org' },
    contactPhone: { type: String, default: '+91 98765 43210' },
    contactAddress: { type: String, default: 'Kalarandi Sports Complex, Kalarandi' },
    socialLinks: {
      instagram: { type: String, default: 'https://instagram.com' },
      twitter: { type: String, default: 'https://x.com' },
      facebook: { type: String, default: 'https://facebook.com' },
      youtube: { type: String, default: 'https://youtube.com' },
    },
    aboutText: {
      type: String,
      default:
        'The Kalarandi Premier League (KPL) is the flagship local football championship bringing together the finest clubs, emerging youth talent, and passionate supporters across Kalarandi.',
    },
  },
  { timestamps: true }
);

export default mongoose.model('TournamentSettings', tournamentSettingsSchema);
