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
  });
};

export const emitMatchUpdate = (io, matchId, payload) => {
  if (!io) return;
  io.to(`match:${matchId}`).emit('match_update', payload);
  io.emit('live_scoreboard_update', payload);
};
