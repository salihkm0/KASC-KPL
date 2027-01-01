export interface Team {
  _id: string;
  name: string;
  shortName: string;
  slug: string;
  logo?: string;
  primaryColor?: string;
  description?: string;
  coach?: string;
  captain?: Player | null;
  foundedYear?: number;
  homeGround?: string;
  isActive: boolean;
  playerCount?: number;
  players?: Player[];
  stats?: TeamStats;
}

export interface TeamStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  cleanSheets?: number;
  yellowCards?: number;
  redCards?: number;
  form?: ('W' | 'D' | 'L')[];
}

export interface StandingsRow extends TeamStats {
  position: number;
  qualifiedForSemiFinal?: boolean;
  team: Team;
}

export interface Player {
  _id: string;
  fullName: string;
  slug: string;
  photo?: string;
  team: Team;
  jerseyNumber: number;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  age?: number;
  dateOfBirth?: string;
  nationality?: string;
  isCaptain: boolean;
  isViceCaptain: boolean;
  isActive: boolean;
  phone?: string;
  address?: string;
  ratings?: {
    ovr?: number;
    pac?: number;
    sho?: number;
    pas?: number;
    dri?: number;
    def?: number;
    phy?: number;
  };
  stats?: PlayerStats;
}

export interface PlayerStats {
  appearances: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
}

export type MatchStatus = 'Upcoming' | 'Live' | 'Half Time' | 'Full Time' | 'Postponed' | 'Cancelled';

export interface Match {
  _id: string;
  matchNumber: number;
  stage?: 'League' | 'Semi-Final' | 'Final';
  stageSlot?: 'SF1' | 'SF2' | 'FINAL' | null;
  round: string;
  matchday: number;
  homeTeam: Team | null;
  awayTeam: Team | null;
  homePlaceholder?: string;
  awayPlaceholder?: string;
  byeTeam?: Team | null;
  matchDate: string;
  kickOffTime: string;
  venue: string;
  status: MatchStatus;
  homeScore: number;
  awayScore: number;
  decidedByPenalties?: boolean;
  homePenalties?: number;
  awayPenalties?: number;
  winner?: Team | null;
  currentMinute: number;
  elapsedSeconds?: number;
  matchDuration?: number;
  half?: 'Not Started' | '1st Half' | 'Half Time' | '2nd Half' | 'Full Time';
  timerRunning: boolean;
  timerStartedAt?: string | null;
  streamUrl?: string;
  showStream?: boolean;
  isResultPublished: boolean;
  matchReport?: string;
  manOfTheMatch?: Player | null;
  homeLineup?: Player[];
  awayLineup?: Player[];
  goalScorers?: MatchEvent[];
  stats?: {
    homePossession: number;
    awayPossession: number;
    homeShots: number;
    awayShots: number;
    homeShotsOnTarget: number;
    awayShotsOnTarget: number;
    homeCorners: number;
    awayCorners: number;
    homeFouls: number;
    awayFouls: number;
  };
}

export interface TournamentOverview {
  totalMatches: number;
  leagueMatchesCount: number;
  completedLeagueCount: number;
  leagueCompleted: boolean;
  qualifiedTeams: StandingsRow[];
  semiFinals: Match[];
  finalMatch: Match | null;
  champion: Team | null;
  standings: StandingsRow[];
}

export interface MatchEvent {
  _id: string;
  match: string | Match;
  team: Team;
  type: 'goal' | 'own_goal' | 'penalty_goal' | 'yellow_card' | 'red_card' | 'substitution' | 'var_note';
  minute: number;
  addedTime?: number;
  player: Player;
  assistPlayer?: Player | null;
  playerOut?: Player | null;
  notes?: string;
}

export interface NewsArticle {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  image?: string;
  status: 'published' | 'draft';
  isFeatured?: boolean;
  publishedAt: string;
  createdAt: string;
}

export interface Sponsor {
  _id: string;
  name: string;
  logo?: string;
  website?: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
}

export interface TournamentSettings {
  _id?: string;
  tournamentName: string;
  shortName: string;
  season: string;
  tagline: string;
  logo?: string;
  bannerImage?: string;
  startDate: string;
  endDate: string;
  numberOfTeams: number;
  format: string;
  pointsForWin: number;
  pointsForDraw: number;
  pointsForLoss: number;
  matchDuration: number;
  defaultVenue: string;
  registrationEnabled: boolean;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  socialLinks?: {
    instagram?: string;
    twitter?: string;
    facebook?: string;
    youtube?: string;
  };
  aboutText?: string;
}

export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin' | 'match_official' | 'editor';
  isActive?: boolean;
  lastLogin?: string;
}
