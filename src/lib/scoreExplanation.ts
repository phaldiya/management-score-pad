import type { GameMode, PlayerRoundData } from '../types/index.ts';
import { calculateScore, type DoubleReason } from './scoreCalculation.ts';

export interface ScoreStep {
  label: string;
  value: string;
}

const DOUBLE_NAMES: Record<DoubleReason, string> = {
  'power-play': 'Power Play',
  'last-play': 'Last play',
};

function withMinusSign(points: number): string {
  return String(points).replace('-', '−');
}

function describeBid(bid: number, result: number, mode: GameMode): string {
  const handsOff = Math.abs(bid - result);
  if (handsOff > 0) {
    if (mode !== 'pro') return 'Missed bid';
    return `${handsOff} ${handsOff === 1 ? 'hand' : 'hands'} ${result > bid ? 'over' : 'under'}: ${handsOff} × −5`;
  }
  if (bid === 0) return 'Exact zero bid';
  return mode === 'classic' ? `Exact bid: ${bid} × 10` : `Exact bid: 10 + 5 × ${bid}`;
}

/** The steps that lead to a score. Null when today's rules don't give it, as in games finished under older ones. */
export function explainScore(
  { bid, result, score, bonus = 0 }: PlayerRoundData,
  mode: GameMode,
  doubleReason: DoubleReason | null,
): ScoreStep[] | null {
  if (result == null || score == null) return null;
  const points = calculateScore(bid, result, mode);
  if (points * (doubleReason ? 2 : 1) + bonus !== score) return null;

  const steps = [{ label: describeBid(bid, result, mode), value: withMinusSign(points) }];
  if (doubleReason && points !== 0) steps.push({ label: DOUBLE_NAMES[doubleReason], value: '× 2' });
  if (bonus > 0) steps.push({ label: '3 or more exact bids in a row', value: `+ ${bonus}` });
  return steps;
}
