import type { GameMode, GameRound, PlayerRoundData } from '../types/index.ts';

const POINTS_PER_HAND = 5;
const STREAK_START = 3;
const STREAK_BONUS = 10;

export function calculateScore(bid: number, result: number, mode: GameMode = 'classic'): number {
  const handsOff = Math.abs(bid - result);
  if (handsOff > 0) return mode === 'pro' ? -POINTS_PER_HAND * handsOff : 0;
  if (mode === 'classic') return bid === 0 ? 10 : bid * 10;
  return 10 + POINTS_PER_HAND * bid;
}

export function countsDouble(gameIndex: number, totalGames: number, mode: GameMode): boolean {
  return mode !== 'classic' && gameIndex === totalGames - 1;
}

/** Scores the whole game at once, because a streak bonus depends on the plays before it. */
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
      // An exact zero keeps a streak going but earns nothing extra, or the safest bid would be the best one.
      const earnsBonus = mode !== 'classic' && streak >= STREAK_START && play.bid > 0;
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
