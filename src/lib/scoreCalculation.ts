import type { GameMode, GameRound, PlayerRoundData, ScoringGame } from '../types/index.ts';

const POINTS_PER_HAND = 5;
const STREAK_START = 3;
const STREAK_BONUS = 10;
const POWER_PLAY_COUNT: Record<GameMode, number> = { classic: 1, advance: 2, pro: 3 };

export function calculateScore(bid: number, result: number, mode: GameMode = 'classic'): number {
  const handsOff = Math.abs(bid - result);
  if (handsOff > 0) return mode === 'pro' ? -POINTS_PER_HAND * handsOff : 0;
  if (mode === 'classic') return bid === 0 ? 10 : bid * 10;
  return 10 + POINTS_PER_HAND * bid;
}

export type DoubleReason = 'power-play' | 'last-play';

export function getDoubleReason(gameIndex: number, game: ScoringGame): DoubleReason | null {
  if (game.powerPlays.slice(0, POWER_PLAY_COUNT[game.gameMode]).includes(gameIndex)) return 'power-play';
  return gameIndex === game.totalGames - 1 ? 'last-play' : null;
}

function getDoubledPlays(rounds: GameRound[], game: ScoringGame): number[] {
  return rounds.filter((round) => getDoubleReason(round.gameIndex, game)).map((round) => round.gameNumber);
}

/** Why a switch is blocked. Names only plays that have started, so it never gives away a Power Play still to come. */
export function getSwitchBlocker(rounds: GameRound[], game: ScoringGame, newMode: GameMode): string | null {
  const before = getDoubledPlays(rounds, game);
  const after = getDoubledPlays(rounds, { ...game, gameMode: newMode });
  // A mode uses all the Power Plays of the mode below it, so a switch only ever adds or only removes some.
  const isAdding = after.length > before.length;
  const changed = isAdding
    ? after.filter((play) => !before.includes(play))
    : before.filter((play) => !after.includes(play));
  if (changed.length === 0) return null;
  const plays = `${changed.length === 1 ? 'play' : 'plays'} ${changed.join(' and ')}`;
  return `${plays} would ${isAdding ? 'start to' : 'no longer'} count double`;
}

/** Scores the whole game at once, because a streak bonus depends on the plays before it. */
export function scoreRounds(rounds: GameRound[], game: ScoringGame): GameRound[] {
  const mode = game.gameMode;
  const streaks = new Map<string, number>();

  return rounds.map((round) => {
    if (round.phase !== 'completed') return round;
    const multiplier = getDoubleReason(round.gameIndex, game) ? 2 : 1;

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
