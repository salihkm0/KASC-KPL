export interface KplTeamInfo {
  _id: string;
  name: string;
  shortName: string;
  slug?: string;
  logo?: string;
  primaryColor?: string;
  coach?: string;
}

export interface AuctionPlayer {
  _id: string;
  player?: string | null;
  fullName: string;
  photo?: string;
  position: string;
  age?: number;
  category: string;
  basePrice: number;
  soldPrice: number;
  status: 'Upcoming' | 'Live' | 'Sold' | 'Unsold';
  soldTo?: {
    _id: string;
    team: KplTeamInfo;
  } | null;
  order: number;
  ratings?: {
    ovr?: number;
    pac?: number;
    sho?: number;
    pas?: number;
    dri?: number;
    def?: number;
    phy?: number;
  };
}

export interface AuctionTeam {
  _id: string;
  team: KplTeamInfo;
  totalPurse: number;
  spent: number;
  maxPlayers: number;
  managerName?: string;
  managerPin?: string;
  squad: AuctionPlayer[];
  squadCount: number;
  remainingPurse: number;
  slotsLeft: number;
  maxBidAllowed: number;
}

export interface AuctionBid {
  _id: string;
  auctionPlayer: string;
  auctionTeam: {
    _id: string;
    team: KplTeamInfo;
  };
  amount: number;
  placedBy: 'auctioneer' | 'manager';
  createdAt: string;
}

export interface AuctionCategory {
  name: string;
  basePrice: number;
  maxBid?: number;
  maxPlayersPerTeam?: number;
  sortOrder?: number;
}

export interface ManagerDashboardConfig {
  allowManagerBidding: boolean;
  showRemainingPurse: boolean;
  showMaxBidAllowed: boolean;
  showLivePlayerDetails: boolean;
  showBoughtPlayers: boolean;
  showOtherTeamsPurse: boolean;
}

export interface BidTier {
  upTo: number;
  increment: number;
}

export interface AuctionSettings {
  _id?: string;
  title: string;
  currencySymbol: string;
  defaultPurse: number;
  maxSquadSize: number;
  defaultBasePrice: number;
  categories?: AuctionCategory[];
  bidIncrements: number[];
  bidTiers?: BidTier[];
  timerSeconds: number;
  managerDashboardConfig?: ManagerDashboardConfig;
  status: 'Idle' | 'Live' | 'Paused' | 'Completed';
  currentPlayer?: AuctionPlayer | null;
  currentBid: number;
  highestBidder?: {
    _id: string;
    team: KplTeamInfo;
    managerName?: string;
  } | null;
  bidEndsAt?: string | null;
}

export interface AuctionState {
  settings: AuctionSettings;
  teams: AuctionTeam[];
  players: AuctionPlayer[];
  bids: AuctionBid[];
  stats: {
    totalPlayers: number;
    upcomingCount: number;
    soldCount: number;
    unsoldCount: number;
    totalSpent: number;
  };
}
