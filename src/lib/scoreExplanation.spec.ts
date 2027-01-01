import { describe, expect, it } from 'vitest';

import type { GameMode } from '../types/index.ts';
import type { DoubleReason } from './scoreCalculation.ts';
import { explainScore } from './scoreExplanation.ts';

interface Play {
  bid: number;
  result: number | null;
  score: number | null;
  bonus?: number;
}

function explain(play: Play, mode: GameMode, doubleReason: DoubleReason | null = null) {
  const steps = explainScore({ playerId: 'p1', isDealer: false, ...play }, mode, doubleReason);
  return steps?.map(({ label, value }) => `${label} | ${value}`);
}

describe('explainScore', () => {
  it.each<[GameMode, Play, string]>([
    ['classic', { bid: 4, result: 4, score: 40 }, 'Exact bid: 4 × 10 | 40'],
    ['advance', { bid: 4, result: 4, score: 30 }, 'Exact bid: 10 + 5 × 4 | 30'],
    ['pro', { bid: 0, result: 0, score: 10 }, 'Exact zero bid | 10'],
    ['classic', { bid: 3, result: 1, score: 0 }, 'Missed bid | 0'],
    ['pro', { bid: 3, result: 1, score: -10 }, '2 hands under: 2 × −5 | −10'],
    ['pro', { bid: 0, result: 1, score: -5 }, '1 hand over: 1 × −5 | −5'],
  ])('explains a plain %s score in one step', (mode, play, step) => {
    expect(explain(play, mode)).toEqual([step]);
  });

  it('adds the streak bonus after doubling', () => {
    expect(explain({ bid: 4, result: 4, score: 70, bonus: 10 }, 'pro', 'power-play')).toEqual([
      'Exact bid: 10 + 5 × 4 | 30',
      'Power Play | × 2',
      '3 or more exact bids in a row | + 10',
    ]);
  });

  it('doubles a loss on the last play', () => {
    expect(explain({ bid: 1, result: 3, score: -20 }, 'pro', 'last-play')).toEqual([
      '2 hands over: 2 × −5 | −10',
      'Last play | × 2',
    ]);
  });

  it('leaves out the doubling when there is nothing to double', () => {
    expect(explain({ bid: 1, result: 3, score: 0 }, 'advance', 'power-play')).toEqual(['Missed bid | 0']);
  });

  it('explains nothing while a play is going, or when older rules gave the score', () => {
    expect(explain({ bid: 1, result: null, score: null }, 'pro')).toBeUndefined();
    expect(explain({ bid: 4, result: 4, score: 14 }, 'advance')).toBeUndefined();
  });
});
