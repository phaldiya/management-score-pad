import type { Suit } from '../types/index.ts';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 9;
export const MAX_PLAYER_NAME_LENGTH = 16;

const TRUMP_ORDER: Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export function getMaxCardsPerPlayer(numPlayers: number): number {
  return Math.floor(52 / numPlayers);
}

export function generateCardSequence(maxCards: number): number[] {
  // y, y-1, ..., 2, 1, 2, ..., y-1, y
  const descending: number[] = [];
  for (let i = maxCards; i >= 1; i--) {
    descending.push(i);
  }
  const ascending: number[] = [];
  for (let i = 2; i <= maxCards; i++) {
    ascending.push(i);
  }
  return [...descending, ...ascending];
}

export function getTotalGames(maxCards: number): number {
  return 2 * maxCards - 1;
}

const MAX_POWER_PLAYS = 3;

/** Classic uses the first pick, Advance the first two and Pro all of them, so switching modes keeps the same plays. */
export function pickPowerPlays(cardSequence: number[]): number[] {
  const lastPlay = cardSequence.length - 1;
  const smallestHand = Math.max(...cardSequence) / 2;
  const candidates = [...cardSequence.keys()].filter((i) => i !== lastPlay && cardSequence[i] >= smallestHand);
  // One always comes late, so players who are behind have something left to play for.
  const lateCandidates = candidates.filter((i) => i > lastPlay / 2);

  const picks: number[] = [];
  while (picks.length < MAX_POWER_PLAYS) {
    const pool = (picks.length === 0 ? lateCandidates : candidates).filter((i) => !picks.includes(i));
    if (pool.length === 0) break;
    picks.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return picks;
}

export function getTrumpForGame(gameIndex: number): Suit {
  return TRUMP_ORDER[gameIndex % 4];
}

export const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '\u2660',
  hearts: '\u2665',
  clubs: '\u2663',
  diamonds: '\u2666',
};

/** A lightning bolt, drawn in a 24 × 24 box. */
export const POWER_PLAY_PATH = 'M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-7z';

export function isSuitRed(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}
