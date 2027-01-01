import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { getSocket } from '../lib/socket';
import { AuctionPlayer, AuctionState, KplTeamInfo } from '../types';

export interface SoldCelebration {
  player: AuctionPlayer;
  team: { _id: string; team: KplTeamInfo };
  amount: number;
}

interface AuctionContextValue {
  state: AuctionState | null;
  loading: boolean;
  refreshState: () => Promise<void>;
  setStateDirect: (next: AuctionState) => void;
  soldEvent: SoldCelebration | null;
  clearSoldEvent: () => void;
  unsoldEvent: { player: AuctionPlayer } | null;
  clearUnsoldEvent: () => void;
  secondsLeft: number;
}

const AuctionContext = createContext<AuctionContextValue>({
  state: null,
  loading: true,
  refreshState: async () => {},
  setStateDirect: () => {},
  soldEvent: null,
  clearSoldEvent: () => {},
  unsoldEvent: null,
  clearUnsoldEvent: () => {},
  secondsLeft: 0,
});

export const AuctionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuctionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [soldEvent, setSoldEvent] = useState<SoldCelebration | null>(null);
  const [unsoldEvent, setUnsoldEvent] = useState<{ player: AuctionPlayer } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const refreshState = async () => {
    try {
      const data = await apiFetch<AuctionState>('/auction/state');
      setState(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshState();

    const socket = getSocket();
    socket.emit('join_auction');

    const handleState = (payload: any) => {
      if (payload?.settings && payload?.teams) {
        setState({
          settings: payload.settings,
          teams: payload.teams,
          players: payload.players || [],
          bids: payload.bids || [],
          stats: payload.stats || {
            totalPlayers: 0,
            upcomingCount: 0,
            soldCount: 0,
            unsoldCount: 0,
            totalSpent: 0,
          },
        });
      }
      if (payload?.soldEvent) {
        setSoldEvent(payload.soldEvent);
      }
      if (payload?.unsoldEvent) {
        setUnsoldEvent(payload.unsoldEvent);
      }
    };

    socket.on('auction_update', handleState);
    socket.on('auction_bid', handleState);
    socket.on('auction_player_live', handleState);
    socket.on('auction_sold', handleState);
    socket.on('auction_unsold', handleState);

    return () => {
      socket.emit('leave_auction');
      socket.off('auction_update', handleState);
      socket.off('auction_bid', handleState);
      socket.off('auction_player_live', handleState);
      socket.off('auction_sold', handleState);
      socket.off('auction_unsold', handleState);
    };
  }, []);

  useEffect(() => {
    if (!soldEvent) return;
    const t = setTimeout(() => setSoldEvent(null), 4500);
    return () => clearTimeout(t);
  }, [soldEvent]);

  useEffect(() => {
    if (!unsoldEvent) return;
    const t = setTimeout(() => setUnsoldEvent(null), 3500);
    return () => clearTimeout(t);
  }, [unsoldEvent]);

  useEffect(() => {
    const endsAt = state?.settings?.bidEndsAt;
    if (!endsAt || state?.settings?.status !== 'Live') {
      setSecondsLeft(0);
      return;
    }
    const calc = () => Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000));
    setSecondsLeft(calc());
    const id = setInterval(() => setSecondsLeft(calc()), 500);
    return () => clearInterval(id);
  }, [state?.settings?.bidEndsAt, state?.settings?.status]);

  return (
    <AuctionContext.Provider
      value={{
        state,
        loading,
        refreshState,
        setStateDirect: setState,
        soldEvent,
        clearSoldEvent: () => setSoldEvent(null),
        unsoldEvent,
        clearUnsoldEvent: () => setUnsoldEvent(null),
        secondsLeft,
      }}
    >
      {children}
    </AuctionContext.Provider>
  );
};

export const useAuction = () => useContext(AuctionContext);
