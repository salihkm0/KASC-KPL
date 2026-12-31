import mongoose from 'mongoose';

const matchEventSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    type: {
      type: String,
      enum: ['goal', 'own_goal', 'penalty_goal', 'yellow_card', 'red_card', 'substitution', 'var_note'],
      required: true,
    },
    minute: { type: Number, required: true, min: 0, max: 130 },
    addedTime: { type: Number, default: 0, min: 0 },
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    assistPlayer: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    playerOut: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('MatchEvent', matchEventSchema);
