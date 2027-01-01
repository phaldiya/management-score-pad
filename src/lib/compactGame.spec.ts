import { describe, expect, it } from 'vitest';

import { appReducer, initialState } from '../context/AppContext.tsx';
import type { AppState, GameMode } from '../types/index.ts';
import { ALL_AVATARS } from './avatars.ts';
import { decodeCompactGame, encodeCompactGame, isCompactGame } from './compactGame.ts';
import { MAX_PLAYER_NAME_LENGTH } from './gameLogic.ts';

const NAMES = ['Isabella', 'Jonathan', 'Kimberly', 'Lawrence', 'Margaret', 'Nicholas', 'Penelope'];

interface GameOptions {
  playerCount?: number;
  roundCount?: number;
  mode?: GameMode;
  avatars?: string[];
}

function startGame({ playerCount = 4, mode = 'classic', avatars = ALL_AVATARS }: GameOptions = {}): AppState {
  const players = NAMES.slice(0, playerCount).map((name, i) => ({ id: `id-${name}`, name, avatar: avatars[i] }));
  const withPlayers = appReducer({ ...initialState, gameMode: mode }, { type: 'SET_PLAYERS', players });
  return appReducer(withPlayers, { type: 'START_GAME' });
}

function startRound(state: AppState): AppState {
  const index = state.currentRoundIndex + 1;
  const cards = state.cardSequence[index];
  return appReducer(state, {
    type: 'START_ROUND',
    dealerId: state.players[index % state.players.length].id,
    bids: state.players.map((p, i) => ({ playerId: p.id, bid: (index * 5 + i * 3) % (cards + 1) })),
  });
}

function completeRound(state: AppState): AppState {
  const cards = state.cardSequence[state.currentRoundIndex];
  const winner = state.currentRoundIndex % state.players.length;
  return appReducer(state, {
    type: 'COMPLETE_ROUND',
    results: state.players.map((p, i) => ({ playerId: p.id, result: i === winner ? cards : 0 })),
  });
}

function playGame(options: GameOptions = {}): AppState {
  let state = startGame(options);
  for (let i = 0; i < (options.roundCount ?? state.totalGames); i++) {
    state = completeRound(startRound(state));
  }
  return state;
}

/** Player ids are not shared, so compare games with ids replaced by seat numbers. */
function withSeatIds(state: AppState): AppState {
  const seatId = (id: string) => `p${state.players.findIndex((p) => p.id === id) + 1}`;
  return {
    ...state,
    players: state.players.map((p) => ({ ...p, id: seatId(p.id) })),
    rounds: state.rounds.map((round) => ({
      ...round,
      playerData: round.playerData.map((pd) => ({ ...pd, playerId: seatId(pd.playerId) })),
    })),
  };
}

function expectRoundTrip(state: AppState): void {
  expect(decodeCompactGame(encodeCompactGame(state))).toEqual(withSeatIds(state));
}

describe('compactGame', () => {
  it.each([3, 4, 5, 6, 7, 8, 9])('restores a finished game with %i players', (playerCount) => {
    expectRoundTrip(playGame({ playerCount }));
  });

  it.each<GameMode>(['classic', 'advance', 'pro'])('restores %s scores', (mode) => {
    expectRoundTrip(playGame({ mode }));
  });

  it('restores a game before the first round', () => {
    expectRoundTrip(startGame());
  });

  it('restores the Power Plays in the order the modes use them', () => {
    const state = { ...startGame({ playerCount: 3 }), powerPlays: [31, 0, 7] };
    expect(decodeCompactGame(encodeCompactGame(state)).powerPlays).toEqual([31, 0, 7]);
  });

  it('restores a game from before Power Plays', () => {
    expectRoundTrip({ ...playGame({ roundCount: 3 }), powerPlays: [] });
  });

  it('restores a round that is still in progress', () => {
    const state = startRound(playGame({ roundCount: 2 }));
    expect(state.rounds.at(-1)?.phase).toBe('in_progress');
    expectRoundTrip(state);
  });

  it('restores every avatar', () => {
    for (let i = 0; i < ALL_AVATARS.length; i++) {
      const avatars = [ALL_AVATARS[i], ALL_AVATARS[(i + 1) % ALL_AVATARS.length], 'legacy-avatar'];
      expectRoundTrip(startGame({ playerCount: 3, avatars }));
    }
  });

  it('restores accented, non-Latin and emoji names', () => {
    const state = startGame({ playerCount: 3 });
    const names = ['Zoë', 'प्रिया', '🎴 Max'];
    expectRoundTrip({ ...state, players: state.players.map((p, i) => ({ ...p, name: names[i] })) });
  });

  it('refuses a game id that is not a UUID', () => {
    expect(() => encodeCompactGame({ ...startGame(), gameId: 'history' })).toThrow();
  });

  it('refuses to encode a value that does not fit instead of sharing a wrong score', () => {
    const state = playGame({ roundCount: 1 });
    state.rounds[0].playerData[0].bid = 99;
    expect(() => encodeCompactGame(state)).toThrow(RangeError);
  });

  it('rejects data with any byte changed', () => {
    const bytes = encodeCompactGame(playGame({ roundCount: 3 }));
    for (let i = 0; i < bytes.length; i++) {
      const changed = bytes.slice();
      changed[i] ^= 1;
      expect(() => decodeCompactGame(changed)).toThrow();
    }
  });

  it('is told apart from the older JSON links', () => {
    expect(isCompactGame(encodeCompactGame(startGame()))).toBe(true);
    expect(isCompactGame(encodeCompactGame({ ...startGame(), powerPlays: [] }))).toBe(true);
    expect(isCompactGame(new TextEncoder().encode('{"v":1}'))).toBe(false);
    expect(isCompactGame(new Uint8Array([0x78, 0x9c]))).toBe(false);
  });

  // Chat apps on Apple devices stop linking part-way through URLs from about 600 characters.
  it.each([3, 4, 5, 6, 7, 8, 9])('keeps the link for a finished %i-player game under 300 characters', (playerCount) => {
    const baseLength = 'https://phaldiya.github.io/management-score-pad/#/import?d=.'.length;
    const encodedLength = Math.ceil((encodeCompactGame(playGame({ playerCount })).length * 4) / 3);
    expect(baseLength + encodedLength).toBeLessThan(300);
  });

  it.each([
    ['Latin', 'W'],
    ['Hindi', 'प'],
  ])('keeps the link linkable with 6 of the longest %s names', (_script, letter) => {
    const state = playGame({ playerCount: 6 });
    const longest = state.players.map((p, i) => ({ ...p, name: `${letter.repeat(MAX_PLAYER_NAME_LENGTH - 1)}${i}` }));
    const game = { ...state, players: longest };
    expectRoundTrip(game);
    const baseLength = 'https://phaldiya.github.io/management-score-pad/#/import?d=.'.length;
    const encodedLength = Math.ceil((encodeCompactGame(game).length * 4) / 3);
    expect(baseLength + encodedLength).toBeLessThan(600);
  });
});
