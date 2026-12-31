import type { GameMode, GameRound, PlayerRoundData } from '../types/index.ts';

const POINTS_PER_HAND = 5;
const STREAK_START = 3;
const STREAK_BONUS = 10;

export function calculateScore(bid: number, result: number, mode: GameMode = 'classic'): number {
  if (mode === 'pro') {
    const handsOff = Math.abs(bid - result);
    return handsOff > 0 ? -POINTS_PER_HAND * handsOff : 10 + POINTS_PER_HAND * bid;
  }
  if (bid !== result) return 0;
  if (mode === 'advance') return 10 + bid;
  return bid === 0 ? 10 : bid * 10;
}

export function countsDouble(gameIndex: number, totalGames: number, mode: GameMode): boolean {
  return mode === 'pro' && gameIndex === totalGames - 1;
}

/** Scores the whole game at once, because a Pro streak bonus depends on the plays before it. */
export function scoreRounds(rounds: GameRound[], mode: GameMode, totalGames: number): GameRound[] {
  const streaks = new Map<string, number>();

  return rounds.map((round) => {
    if (round.phase !== 'completed') return round;
    const multiplier = countsDouble(round.gameIndex, totalGames, mode) ? 2 : 1;

    const playerData = round.playerData.map(({ bonus: _, ...play }): PlayerRoundData => {
      if (play.result == null) return { ...play, score: null };
      const score = calculateScore(play.bid, play.result, mode) * multiplier;

      const streak = play.bid === play.result ? (streaks.get(play.playerId) ?? 0) + 1 : 0;
      streaks.set(play.playerId, streak);
      const earnsBonus = mode === 'pro' && streak >= STREAK_START;
      return earnsBonus ? { ...play, score: score + STREAK_BONUS, bonus: STREAK_BONUS } : { ...play, score };
    });
    return { ...round, playerData };
  });
}

export function getCumulativeScore(rounds: GameRound[], playerId: string, upToIndex: number): number {
  let total = 0;
  for (let i = 0; i <= upToIndex; i++) {
    const round = rounds[i];
    if (round?.phase !== 'completed') continue;
    const pd = round.playerData.find((p) => p.playerId === playerId);
    if (pd?.score != null) {
      total += pd.score;
    }
  }
  return total;
}
