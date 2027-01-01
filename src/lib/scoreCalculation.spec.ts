import { describe, expect, it } from 'vitest';

import { completedRound, inProgressRound } from '../../tests/helpers/fixtures.ts';
import type { GameMode, GameRound, PlayerRoundData } from '../types/index.ts';
import {
  calculateScore,
  getCumulativeScore,
  getDoubleReason,
  getSwitchBlocker,
  scoreRounds,
} from './scoreCalculation.ts';

function scoreGame(rounds: GameRound[], gameMode: GameMode, totalGames: number, powerPlays: number[] = []) {
  return scoreRounds(rounds, { gameMode, totalGames, powerPlays });
}

function scoreRound(playerData: PlayerRoundData[], mode: GameMode = 'classic'): PlayerRoundData[] {
  return scoreGame([{ ...completedRound, playerData }], mode, 33)[0].playerData;
}

describe('scoreCalculation spec', () => {
  it('calculateScore(10, 10) returns 100', () => {
    expect(calculateScore(10, 10)).toBe(100);
  });

  it('calculateScore(1, 0) returns 0', () => {
    expect(calculateScore(1, 0)).toBe(0);
  });

  it('calculateScore(0, 1) returns 0', () => {
    expect(calculateScore(0, 1)).toBe(0);
  });

  it('calculateScore(5, 6) returns 0', () => {
    expect(calculateScore(5, 6)).toBe(0);
  });

  it('getCumulativeScore with empty rounds returns 0', () => {
    expect(getCumulativeScore([], 'p1', 0)).toBe(0);
  });

  it('getCumulativeScore with index beyond bounds returns safe result', () => {
    expect(getCumulativeScore([completedRound], 'p1', 99)).toBe(30);
  });

  it('getCumulativeScore with negative index returns 0', () => {
    expect(getCumulativeScore([completedRound], 'p1', -1)).toBe(0);
  });

  it('getCumulativeScore skips rounds with phase bidding', () => {
    const biddingRound = { ...completedRound, phase: 'bidding' as const };
    expect(getCumulativeScore([biddingRound], 'p1', 0)).toBe(0);
  });

  it('scoreRounds does not mutate input array', () => {
    const input = [{ playerId: 'p1', bid: 3, result: 3, score: null, isDealer: false }];
    const originalRef = input[0];
    scoreRound(input);
    expect(input[0]).toBe(originalRef);
    expect(input[0].score).toBeNull();
  });

  it('scoreRounds returns new array references', () => {
    const input = [{ playerId: 'p1', bid: 3, result: 3, score: null, isDealer: false }];
    const result = scoreRound(input);
    expect(result).not.toBe(input);
    expect(result[0]).not.toBe(input[0]);
  });
});

describe('scoreCalculation – smoke', () => {
  describe('calculateScore', () => {
    it('bid=2, result=2 → 20', () => {
      expect(calculateScore(2, 2)).toBe(20);
    });

    it('bid=0, result=0 → 10', () => {
      expect(calculateScore(0, 0)).toBe(10);
    });

    it('bid=2, result=1 → 0 (miss)', () => {
      expect(calculateScore(2, 1)).toBe(0);
    });

    it('bid=0, result=3 → 0 (miss)', () => {
      expect(calculateScore(0, 3)).toBe(0);
    });
  });

  describe('scoreRounds', () => {
    it('updates score fields for all players', () => {
      const playerData = [
        { playerId: 'p1', bid: 2, result: 2, score: null, isDealer: true },
        { playerId: 'p2', bid: 0, result: 0, score: null, isDealer: false },
        { playerId: 'p3', bid: 3, result: 1, score: null, isDealer: false },
      ];
      const scored = scoreRound(playerData);
      expect(scored[0].score).toBe(20);
      expect(scored[1].score).toBe(10);
      expect(scored[2].score).toBe(0);
    });
  });

  describe('getCumulativeScore', () => {
    it('single completed round returns correct sum', () => {
      const rounds = [completedRound];
      expect(getCumulativeScore(rounds, 'p1', 0)).toBe(30);
      expect(getCumulativeScore(rounds, 'p2', 0)).toBe(0);
      expect(getCumulativeScore(rounds, 'p3', 0)).toBe(10);
    });
  });
});

describe('scoreCalculation – deep', () => {
  describe('multi-round cumulative scores', () => {
    const round2: GameRound = {
      gameIndex: 1,
      gameNumber: 2,
      cardCount: 16,
      trump: 'hearts',
      phase: 'completed',
      playerData: [
        { playerId: 'p1', bid: 0, result: 0, score: 10, isDealer: false },
        { playerId: 'p2', bid: 4, result: 4, score: 40, isDealer: true },
        { playerId: 'p3', bid: 1, result: 2, score: 0, isDealer: false },
      ],
    };

    const round3: GameRound = {
      gameIndex: 2,
      gameNumber: 3,
      cardCount: 15,
      trump: 'clubs',
      phase: 'completed',
      playerData: [
        { playerId: 'p1', bid: 5, result: 5, score: 50, isDealer: false },
        { playerId: 'p2', bid: 0, result: 1, score: 0, isDealer: false },
        { playerId: 'p3', bid: 2, result: 2, score: 20, isDealer: true },
      ],
    };

    const rounds = [completedRound, round2, round3];

    it('cumulative at index 0', () => {
      expect(getCumulativeScore(rounds, 'p1', 0)).toBe(30);
      expect(getCumulativeScore(rounds, 'p2', 0)).toBe(0);
      expect(getCumulativeScore(rounds, 'p3', 0)).toBe(10);
    });

    it('cumulative at index 1', () => {
      expect(getCumulativeScore(rounds, 'p1', 1)).toBe(40);
      expect(getCumulativeScore(rounds, 'p2', 1)).toBe(40);
      expect(getCumulativeScore(rounds, 'p3', 1)).toBe(10);
    });

    it('cumulative at index 2', () => {
      expect(getCumulativeScore(rounds, 'p1', 2)).toBe(90);
      expect(getCumulativeScore(rounds, 'p2', 2)).toBe(40);
      expect(getCumulativeScore(rounds, 'p3', 2)).toBe(30);
    });
  });

  describe('skips non-completed rounds', () => {
    it('in_progress round does not contribute to cumulative', () => {
      const rounds = [completedRound, inProgressRound];
      expect(getCumulativeScore(rounds, 'p1', 1)).toBe(30);
    });
  });

  describe('edge: player not found returns 0', () => {
    it('unknown playerId returns 0', () => {
      expect(getCumulativeScore([completedRound], 'unknown', 0)).toBe(0);
    });
  });

  describe('scoreRounds with null results', () => {
    it('null result → null score', () => {
      const playerData = [{ playerId: 'p1', bid: 2, result: null, score: null, isDealer: true }];
      const scored = scoreRound(playerData);
      expect(scored[0].score).toBeNull();
    });
  });

  describe('all scoring paths: bid=N result=N → N*10', () => {
    it.each([1, 2, 3, 4, 5])('bid=%i result=%i → %i*10', (n) => {
      expect(calculateScore(n, n)).toBe(n * 10);
    });
  });

  describe('advance mode', () => {
    it('exact bid met → 10 + 5 × bid', () => {
      expect(calculateScore(3, 3, 'advance')).toBe(25);
    });

    it.each([1, 2, 3, 4, 5])('bid=%i result=%i → 10 + 5×%i', (n) => {
      expect(calculateScore(n, n, 'advance')).toBe(10 + 5 * n);
    });

    it('zero bid (nil) met → 10', () => {
      expect(calculateScore(0, 0, 'advance')).toBe(10);
    });

    it('bid missed (over) → 0', () => {
      expect(calculateScore(3, 5, 'advance')).toBe(0);
    });

    it('bid missed (under) → 0', () => {
      expect(calculateScore(3, 2, 'advance')).toBe(0);
    });

    it('scoreRounds applies advance scoring', () => {
      const playerData = [
        { playerId: 'p1', bid: 2, result: 2, score: null, isDealer: true },
        { playerId: 'p2', bid: 0, result: 0, score: null, isDealer: false },
        { playerId: 'p3', bid: 3, result: 1, score: null, isDealer: false },
      ];
      const scored = scoreRound(playerData, 'advance');
      expect(scored[0].score).toBe(20);
      expect(scored[1].score).toBe(10);
      expect(scored[2].score).toBe(0);
    });
  });

  describe('pro mode', () => {
    it.each([
      [0, 10],
      [1, 15],
      [2, 20],
      [5, 35],
    ])('exact bid of %i → %i', (bid, score) => {
      expect(calculateScore(bid, bid, 'pro')).toBe(score);
    });

    it.each([
      [3, 4, -5],
      [3, 2, -5],
      [3, 6, -15],
      [4, 0, -20],
      [0, 1, -5],
      [0, 2, -10],
    ])('bid %i, won %i → %i', (bid, won, score) => {
      expect(calculateScore(bid, won, 'pro')).toBe(score);
    });
  });
});

describe('scoreRounds', () => {
  const LONG_GAME = 33;

  /** One player's game, written as [bid, won] for each play. */
  function game(...plays: [number, number][]): GameRound[] {
    return plays.map(([bid, result], gameIndex) => ({
      ...completedRound,
      gameIndex,
      gameNumber: gameIndex + 1,
      playerData: [{ playerId: 'p1', bid, result, score: null, isDealer: false }],
    }));
  }
  const scores = (rounds: GameRound[]) => rounds.map((r) => r.playerData[0].score);
  const bonuses = (rounds: GameRound[]) => rounds.map((r) => r.playerData[0].bonus);

  it.each<GameMode>(['advance', 'pro'])(
    'adds 10 from the third exact bid in a row on in %s, but not to a zero bid',
    (mode) => {
      const rounds = scoreGame(game([1, 1], [0, 0], [2, 2], [0, 0], [1, 1]), mode, LONG_GAME);
      expect(scores(rounds)).toEqual([15, 10, 30, 10, 25]);
      expect(bonuses(rounds)).toEqual([undefined, undefined, 10, undefined, 10]);
    },
  );

  it('starts the count again after a miss', () => {
    const rounds = scoreGame(game([1, 1], [1, 1], [1, 2], [1, 1], [1, 1], [1, 1]), 'pro', LONG_GAME);
    expect(scores(rounds)).toEqual([15, 15, -5, 15, 15, 25]);
  });

  it('counts each player on their own', () => {
    const rounds = game([1, 1], [1, 1], [1, 1]).map((round, i) => ({
      ...round,
      playerData: [
        ...round.playerData,
        { playerId: 'p2', bid: 1, result: i === 1 ? 0 : 1, score: null, isDealer: false },
      ],
    }));
    expect(scoreGame(rounds, 'pro', LONG_GAME)[2].playerData.map((pd) => pd.score)).toEqual([25, 15]);
  });

  it.each<[GameMode, number[]]>([
    ['classic', [20, 20, 40]],
    ['advance', [20, 20, 50]],
    ['pro', [20, 20, 50]],
  ])('doubles the last play in %s', (mode, expected) => {
    expect(scores(scoreGame(game([2, 2], [2, 2], [2, 2]), mode, 3))).toEqual(expected);
  });

  it('doubles the last play, wins and losses alike', () => {
    expect(scores(scoreGame(game([1, 2], [2, 2]), 'pro', 2))).toEqual([-5, 40]);
    expect(scores(scoreGame(game([1, 1], [2, 4]), 'pro', 2))).toEqual([15, -20]);
  });

  it.each<[GameMode, number[]]>([
    ['classic', [20, 20, 0]],
    ['advance', [20, 20, 0]],
  ])('never charges for a miss in %s', (mode, expected) => {
    expect(scores(scoreGame(game([2, 2], [2, 2], [2, 4]), mode, 3))).toEqual(expected);
  });

  it('does not double a streak bonus on the last play', () => {
    expect(scores(scoreGame(game([1, 1], [1, 1], [1, 1]), 'pro', 3))).toEqual([15, 15, 40]);
  });

  it.each<[GameMode, number[]]>([
    ['classic', [20, 20, 40, 20, 40]],
    ['advance', [40, 20, 50, 30, 50]],
    ['pro', [40, 40, 50, 30, 50]],
  ])('doubles the Power Plays %s uses, without the streak bonus', (mode, expected) => {
    const rounds = game([2, 2], [2, 2], [2, 2], [2, 2], [2, 2]);
    expect(scores(scoreGame(rounds, mode, 5, [2, 0, 1]))).toEqual(expected);
  });

  it('doubles the penalty for missing a Power Play in pro', () => {
    expect(scores(scoreGame(game([1, 3]), 'pro', LONG_GAME, [0]))).toEqual([-20]);
  });

  it('gives no streak bonuses in classic, even after switching from pro', () => {
    const pro = scoreGame(game([1, 1], [1, 1], [1, 1]), 'pro', 3);
    const rounds = scoreGame(pro, 'classic', 3);
    expect(scores(rounds)).toEqual([10, 10, 20]);
    expect(rounds[2].playerData[0]).not.toHaveProperty('bonus');
  });

  it('leaves a play that is still going unscored', () => {
    const rounds = scoreGame([completedRound, inProgressRound], 'pro', LONG_GAME);
    expect(rounds[1]).toBe(inProgressRound);
  });
});

describe('getDoubleReason', () => {
  const reasons = (gameMode: GameMode) =>
    [0, 1, 2, 3, 4].map((i) => getDoubleReason(i, { gameMode, totalGames: 5, powerPlays: [3, 0, 1] }));

  it.each<[GameMode, ReturnType<typeof reasons>]>([
    ['classic', [null, null, null, 'power-play', 'last-play']],
    ['advance', ['power-play', null, null, 'power-play', 'last-play']],
    ['pro', ['power-play', 'power-play', null, 'power-play', 'last-play']],
  ])('says why plays count double in %s', (mode, expected) => {
    expect(reasons(mode)).toEqual(expected);
  });
});

describe('getSwitchBlocker', () => {
  const blocker = (from: GameMode, to: GameMode, startedPlays = 6) => {
    const rounds = Array.from({ length: startedPlays }, (_, i) => ({
      ...completedRound,
      gameIndex: i,
      gameNumber: i + 1,
    }));
    return getSwitchBlocker(rounds, { gameMode: from, totalGames: 8, powerPlays: [5, 1, 3] }, to);
  };

  it.each<[GameMode, GameMode, string | null]>([
    ['pro', 'advance', 'play 4 would no longer count double'],
    ['pro', 'classic', 'plays 2 and 4 would no longer count double'],
    ['advance', 'pro', 'play 4 would start to count double'],
    ['classic', 'pro', 'plays 2 and 4 would start to count double'],
    ['pro', 'pro', null],
  ])('says what would change from %s to %s', (from, to, expected) => {
    expect(blocker(from, to)).toBe(expected);
  });

  it('allows a switch that only changes plays still to come', () => {
    expect(blocker('classic', 'pro', 1)).toBeNull();
    expect(blocker('classic', 'pro', 3)).toBe('play 2 would start to count double');
    expect(blocker('classic', 'advance', 5)).toBe('play 2 would start to count double');
    expect(blocker('advance', 'pro', 3)).toBeNull();
  });
});
