export const initMatchSocket = (io) => {
  io.on('connection', (socket) => {
    socket.on('join_match', (matchId) => {
      if (matchId) {
        socket.join(`match:${matchId}`);
      }
    });

    socket.on('leave_match', (matchId) => {
      if (matchId) {
        socket.leave(`match:${matchId}`);
      }
    });

    socket.on('join_auction', () => {
      socket.join('auction:live');
    });

    socket.on('leave_auction', () => {
      socket.leave('auction:live');
    });
  });
};

export const emitMatchUpdate = (io, matchId, payload) => {
  if (!io) return;
  io.to(`match:${matchId}`).emit('match_update', payload);
  io.emit('live_scoreboard_update', payload);
};

export const emitAuctionUpdate = (io, eventName, payload) => {
  if (!io) return;
  io.to('auction:live').emit(eventName, payload);
  io.emit(eventName, payload);
};
