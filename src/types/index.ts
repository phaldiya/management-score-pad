export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';

export type GamePhase = 'setup' | 'playing';

export type RoundPhase = 'bidding' | 'in_progress' | 'completed';

export type GameMode = 'classic' | 'advance' | 'pro';

export interface Player {
  id: string;
  name: string;
  avatar: string;
}

export interface PlayerRoundData {
  playerId: string;
  bid: number;
  result: number | null;
  score: number | null;
  /** Streak bonus already included in the score. */
  bonus?: number;
  isDealer: boolean;
}

export interface RoundPlay {
  playerId: string;
  bid: number;
  result: number;
}

export interface GameRound {
  gameIndex: number;
  gameNumber: number;
  cardCount: number;
  trump: Suit;
  phase: RoundPhase;
  playerData: PlayerRoundData[];
}

export interface AppState {
  gameId: string | null;
  gamePhase: GamePhase;
  gameMode: GameMode;
  players: Player[];
  rounds: GameRound[];
  currentRoundIndex: number;
  cardSequence: number[];
  maxCardsPerPlayer: number;
  totalGames: number;
  /** Game indexes picked at the start, in the order the modes use them. Empty for games from before Power Plays. */
  powerPlays: number[];
}

export type ScoringGame = Pick<AppState, 'gameMode' | 'totalGames' | 'powerPlays'>;

export type AppAction =
  | { type: 'SET_PLAYERS'; players: Player[] }
  | { type: 'START_GAME' }
  | { type: 'START_ROUND'; bids: { playerId: string; bid: number }[]; dealerId: string }
  | { type: 'COMPLETE_ROUND'; results: { playerId: string; result: number }[] }
  | { type: 'REORDER_PLAYERS'; fromIndex: number; toIndex: number }
  | { type: 'UPDATE_BIDS'; bids: { playerId: string; bid: number }[] }
  | { type: 'EDIT_ROUND'; roundIndex: number; plays: RoundPlay[] }
  | { type: 'SET_GAME_MODE'; mode: GameMode }
  | { type: 'UNDO_LAST_ROUND' }
  | { type: 'RESET_GAME' }
  | { type: 'LOAD_STATE'; state: AppState };
