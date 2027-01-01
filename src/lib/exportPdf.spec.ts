import { describe, expect, it } from 'vitest';

import { completedRound, inProgressRound, testPlayers } from '../../tests/helpers/fixtures.ts';
import type { ScoringGame } from '../types/index.ts';
import { buildScoreTable } from './exportPdf.ts';

const classicGame: ScoringGame = { gameMode: 'classic', totalGames: 33, powerPlays: [] };

describe('buildScoreTable', () => {
  it('totals the finished plays and marks the leader', () => {
    const { players } = buildScoreTable(testPlayers, [completedRound, inProgressRound], classicGame);
    expect(players).toEqual([
      { name: 'Alice', total: 30, isLeader: true },
      { name: 'Bob', total: 0, isLeader: false },
      { name: 'Charlie', total: 10, isLeader: false },
    ]);
  });

  it('shows the score, bid and hands won of a finished play', () => {
    const [play] = buildScoreTable(testPlayers, [completedRound], classicGame).plays;
    expect(play).toMatchObject({ cardCount: 17, trump: 'spades' });
    expect(play.cells).toEqual([
      { status: 'made', score: '30', bidAndWon: '3 / 3', isDealer: true },
      { status: 'missed', score: '0', bidAndWon: '2 / 1', isDealer: false },
      { status: 'made', score: '10', bidAndWon: '0 / 0', isDealer: false },
    ]);
  });

  it('shows only the bid while a play is still going', () => {
    const [play] = buildScoreTable(testPlayers, [inProgressRound], classicGame).plays;
    expect(play.cells[1]).toEqual({ status: 'playing', score: '–', bidAndWon: '3 / –', isDealer: true });
  });

  it('has no leader before anyone scores', () => {
    const { players } = buildScoreTable(testPlayers, [inProgressRound], classicGame);
    expect(players.map(({ total, isLeader }) => ({ total, isLeader }))).toEqual(
      testPlayers.map(() => ({ total: 0, isLeader: false })),
    );
  });

  it('marks every player who shares the lead', () => {
    const tied = {
      ...completedRound,
      playerData: completedRound.playerData.map((data) => ({ ...data, score: data.playerId === 'p2' ? 0 : 20 })),
    };
    expect(buildScoreTable(testPlayers, [tied], classicGame).players.map((p) => p.isLeader)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it('marks the Power Plays', () => {
    const { plays } = buildScoreTable(testPlayers, [completedRound, inProgressRound], {
      ...classicGame,
      powerPlays: [inProgressRound.gameIndex],
    });
    expect(plays.map((play) => play.isPowerPlay)).toEqual([false, true]);
  });

  it('leaves a gap for a player without data in a play', () => {
    const round = { ...completedRound, playerData: completedRound.playerData.slice(0, 2) };
    expect(buildScoreTable(testPlayers, [round], classicGame).plays[0].cells[2]).toBeNull();
  });
});
