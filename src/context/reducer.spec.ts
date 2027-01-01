import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { completedRound, testPlayers } from '../../tests/helpers/fixtures.ts';
import { applyActions, createTestState } from '../../tests/helpers/testReducer.ts';
import { getCumulativeScore } from '../lib/scoreCalculation.ts';
import type { AppState, GameMode } from '../types/index.ts';
import { appReducer, initialState } from './AppContext.tsx';

// Power Plays are picked at random. This puts them at the end of the game, past the plays these tests score.
beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.999);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('reducer spec', () => {
  it('unknown action type returns state unchanged', () => {
    const state = createTestState();
    // @ts-expect-error testing unknown action
    const result = appReducer(state, { type: 'UNKNOWN_ACTION' });
    expect(result).toBe(state);
  });

  it('START_ROUND with missing player in bids defaults to bid=0', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16, 15],
      currentRoundIndex: -1,
    });
    const result = appReducer(state, {
      type: 'START_ROUND',
      bids: [{ playerId: 'p1', bid: 3 }], // p2, p3 missing
      dealerId: 'p1',
    });
    const pd = result.rounds[0].playerData;
    expect(pd.find((p) => p.playerId === 'p2')!.bid).toBe(0);
    expect(pd.find((p) => p.playerId === 'p3')!.bid).toBe(0);
  });

  it('COMPLETE_ROUND with missing player in results defaults to result=0', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [
        {
          gameIndex: 0,
          gameNumber: 1,
          cardCount: 17,
          trump: 'spades',
          phase: 'in_progress',
          playerData: [
            { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
            { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
            { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
          ],
        },
      ],
    });
    const result = appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: [{ playerId: 'p1', result: 3 }], // p2, p3 missing
    });
    const pd = result.rounds[0].playerData;
    expect(pd.find((p) => p.playerId === 'p2')!.result).toBe(0);
    expect(pd.find((p) => p.playerId === 'p3')!.result).toBe(0);
  });

  it('UPDATE_BIDS updates bids on current in-progress round', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [
        {
          gameIndex: 0,
          gameNumber: 1,
          cardCount: 17,
          trump: 'spades',
          phase: 'in_progress',
          playerData: [
            { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
            { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
            { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
          ],
        },
      ],
    });
    const result = appReducer(state, {
      type: 'UPDATE_BIDS',
      bids: [
        { playerId: 'p1', bid: 5 },
        { playerId: 'p2', bid: 4 },
        { playerId: 'p3', bid: 6 },
      ],
    });
    const pd = result.rounds[0].playerData;
    expect(pd[0].bid).toBe(5);
    expect(pd[1].bid).toBe(4);
    expect(pd[2].bid).toBe(6);
  });

  it('UPDATE_BIDS preserves phase, trump, and dealer', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [
        {
          gameIndex: 0,
          gameNumber: 1,
          cardCount: 17,
          trump: 'spades',
          phase: 'in_progress',
          playerData: [
            { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
            { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
            { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
          ],
        },
      ],
    });
    const result = appReducer(state, {
      type: 'UPDATE_BIDS',
      bids: [{ playerId: 'p1', bid: 5 }],
    });
    const round = result.rounds[0];
    expect(round.phase).toBe('in_progress');
    expect(round.trump).toBe('spades');
    expect(round.playerData[0].isDealer).toBe(true);
    expect(round.playerData[1].isDealer).toBe(false);
  });

  it('UPDATE_BIDS does not mutate previous state', () => {
    const inProgressRound = {
      gameIndex: 0,
      gameNumber: 1,
      cardCount: 17,
      trump: 'spades' as const,
      phase: 'in_progress' as const,
      playerData: [
        { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
        { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
        { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
      ],
    };
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound],
    });
    const pdBefore = state.rounds[0].playerData[0];
    appReducer(state, {
      type: 'UPDATE_BIDS',
      bids: [{ playerId: 'p1', bid: 99 }],
    });
    expect(state.rounds[0].playerData[0]).toBe(pdBefore);
    expect(state.rounds[0].playerData[0].bid).toBe(3);
  });

  it('UPDATE_BIDS with missing player falls back to existing bid', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [
        {
          gameIndex: 0,
          gameNumber: 1,
          cardCount: 17,
          trump: 'spades',
          phase: 'in_progress',
          playerData: [
            { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
            { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
            { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
          ],
        },
      ],
    });
    const result = appReducer(state, {
      type: 'UPDATE_BIDS',
      bids: [{ playerId: 'p1', bid: 7 }], // p2, p3 missing
    });
    const pd = result.rounds[0].playerData;
    expect(pd[0].bid).toBe(7);
    expect(pd[1].bid).toBe(2); // unchanged
    expect(pd[2].bid).toBe(0); // unchanged
  });

  it('REORDER_PLAYERS same index produces no change', () => {
    const state = createTestState({ players: testPlayers });
    const result = appReducer(state, { type: 'REORDER_PLAYERS', fromIndex: 1, toIndex: 1 });
    expect(result.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
  });

  it('REORDER_PLAYERS last to first', () => {
    const state = createTestState({ players: testPlayers });
    const result = appReducer(state, { type: 'REORDER_PLAYERS', fromIndex: 2, toIndex: 0 });
    expect(result.players.map((p) => p.id)).toEqual(['p3', 'p1', 'p2']);
  });

  it('REORDER_PLAYERS first to last', () => {
    const state = createTestState({ players: testPlayers });
    const result = appReducer(state, { type: 'REORDER_PLAYERS', fromIndex: 0, toIndex: 2 });
    expect(result.players.map((p) => p.id)).toEqual(['p2', 'p3', 'p1']);
  });

  it.each([
    { count: 4, expectedMax: 13, expectedTotal: 25 },
    { count: 5, expectedMax: 10, expectedTotal: 19 },
    { count: 6, expectedMax: 8, expectedTotal: 15 },
  ])(
    'START_GAME with $count players gives maxCards=$expectedMax, totalGames=$expectedTotal',
    ({ count, expectedMax, expectedTotal }) => {
      const players = Array.from({ length: count }, (_, i) => ({
        id: `p${i + 1}`,
        name: `Player ${i + 1}`,
        avatar: 'bottts:Zoe',
      }));
      const state = createTestState({ players });
      const result = appReducer(state, { type: 'START_GAME' });
      expect(result.maxCardsPerPlayer).toBe(expectedMax);
      expect(result.totalGames).toBe(expectedTotal);
      expect(result.cardSequence).toHaveLength(expectedTotal);
    },
  );

  it('START_ROUND does not mutate previous state object', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: -1,
      rounds: [],
    });
    const roundsBefore = state.rounds;
    appReducer(state, {
      type: 'START_ROUND',
      bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
      dealerId: 'p1',
    });
    expect(state.rounds).toBe(roundsBefore);
    expect(state.rounds).toHaveLength(0);
  });

  it('COMPLETE_ROUND does not mutate previous state rounds', () => {
    const inProgressRound = {
      gameIndex: 0,
      gameNumber: 1,
      cardCount: 17,
      trump: 'spades' as const,
      phase: 'in_progress' as const,
      playerData: [
        { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
        { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
        { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
      ],
    };
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound],
    });
    const roundRef = state.rounds[0];
    appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
    });
    expect(state.rounds[0]).toBe(roundRef);
    expect(state.rounds[0].phase).toBe('in_progress');
  });
});

describe('reducer – deep', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('SET_PLAYERS → START_GAME', () => {
    it('sets up game with correct fields', () => {
      const state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      expect(state.gameId).toBeTruthy();
      expect(state.gamePhase).toBe('playing');
      expect(state.players).toEqual(testPlayers);
      expect(state.maxCardsPerPlayer).toBe(17);
      expect(state.totalGames).toBe(33);
      expect(state.cardSequence).toHaveLength(33);
      expect(state.cardSequence[0]).toBe(17);
    });
  });

  describe('START_ROUND', () => {
    it('creates round with correct cardCount, trump, bids, dealerId', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 3 },
          { playerId: 'p2', bid: 2 },
          { playerId: 'p3', bid: 1 },
        ],
        dealerId: 'p1',
      });

      expect(state.currentRoundIndex).toBe(0);
      expect(state.rounds).toHaveLength(1);

      const round = state.rounds[0];
      expect(round.cardCount).toBe(17);
      expect(round.trump).toBe('spades');
      expect(round.phase).toBe('in_progress');
      expect(round.playerData[0].bid).toBe(3);
      expect(round.playerData[0].isDealer).toBe(true);
      expect(round.playerData[1].bid).toBe(2);
      expect(round.playerData[1].isDealer).toBe(false);
    });
  });

  describe('COMPLETE_ROUND', () => {
    it('sets scores and marks phase as completed', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 3 },
          { playerId: 'p2', bid: 0 },
          { playerId: 'p3', bid: 2 },
        ],
        dealerId: 'p1',
      });

      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 3 },
          { playerId: 'p2', result: 0 },
          { playerId: 'p3', result: 1 },
        ],
      });

      const round = state.rounds[0];
      expect(round.phase).toBe('completed');
      expect(round.playerData[0].score).toBe(30);
      expect(round.playerData[1].score).toBe(10);
      expect(round.playerData[2].score).toBe(0);
    });
  });

  describe('UNDO_LAST_ROUND', () => {
    it('removes last completed round and decrements currentRoundIndex', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
      });
      expect(state.rounds).toHaveLength(1);
      expect(state.currentRoundIndex).toBe(0);

      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.rounds).toHaveLength(0);
      expect(state.currentRoundIndex).toBe(-1);
    });

    it('returns state unchanged when no rounds exist', () => {
      const state = createTestState({
        gameId: 'g1',
        gamePhase: 'playing',
        players: testPlayers,
        rounds: [],
        currentRoundIndex: -1,
      });
      const result = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(result).toBe(state);
    });

    it('returns state unchanged when last round is in_progress', () => {
      const state = createTestState({
        gameId: 'g1',
        gamePhase: 'playing',
        players: testPlayers,
        cardSequence: [17, 16],
        currentRoundIndex: 0,
        rounds: [
          {
            gameIndex: 0,
            gameNumber: 1,
            cardCount: 17,
            trump: 'spades',
            phase: 'in_progress',
            playerData: [
              { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
              { playerId: 'p2', bid: 2, result: null, score: null, isDealer: false },
              { playerId: 'p3', bid: 0, result: null, score: null, isDealer: false },
            ],
          },
        ],
      });
      const result = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(result).toBe(state);
    });

    it('does not mutate previous state', () => {
      const completedRound = {
        gameIndex: 0,
        gameNumber: 1,
        cardCount: 17,
        trump: 'spades' as const,
        phase: 'completed' as const,
        playerData: [
          { playerId: 'p1', bid: 3, result: 3, score: 30, isDealer: true },
          { playerId: 'p2', bid: 2, result: 2, score: 20, isDealer: false },
          { playerId: 'p3', bid: 0, result: 0, score: 10, isDealer: false },
        ],
      };
      const state = createTestState({
        gameId: 'g1',
        gamePhase: 'playing',
        players: testPlayers,
        cardSequence: [17, 16],
        currentRoundIndex: 0,
        rounds: [completedRound],
      });
      const roundsBefore = state.rounds;
      appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.rounds).toBe(roundsBefore);
      expect(state.rounds).toHaveLength(1);
      expect(state.currentRoundIndex).toBe(0);
    });

    it('preserves gameId, gamePhase, players, and cardSequence', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);
      const { gameId, gamePhase, players, cardSequence, totalGames } = state;

      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
      });
      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });

      expect(state.gameId).toBe(gameId);
      expect(state.gamePhase).toBe(gamePhase);
      expect(state.players).toEqual(players);
      expect(state.cardSequence).toEqual(cardSequence);
      expect(state.totalGames).toBe(totalGames);
    });

    it('only removes last completed round when in-progress round follows', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Complete round 1
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
      });

      // Start round 2 (in progress, not completed)
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 2 })),
        dealerId: 'p2',
      });
      expect(state.rounds).toHaveLength(2);
      expect(state.rounds[1].phase).toBe('in_progress');

      // UNDO should not remove in-progress round
      const result = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(result).toBe(state);
    });

    it('allows replay after delete — START_ROUND uses same card sequence slot', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Play and complete round 1
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
        dealerId: 'p1',
      });
      const firstRoundCardCount = state.rounds[0].cardCount;
      const firstRoundTrump = state.rounds[0].trump;

      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
      });

      // Delete it
      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.currentRoundIndex).toBe(-1);

      // Replay — should get same cardCount and trump
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 2 })),
        dealerId: 'p1',
      });
      expect(state.rounds[0].cardCount).toBe(firstRoundCardCount);
      expect(state.rounds[0].trump).toBe(firstRoundTrump);
      expect(state.currentRoundIndex).toBe(0);
    });

    it('consecutive deletes remove rounds one by one', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Play 3 rounds
      for (let i = 0; i < 3; i++) {
        state = appReducer(state, {
          type: 'START_ROUND',
          bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
          dealerId: testPlayers[i].id,
        });
        state = appReducer(state, {
          type: 'COMPLETE_ROUND',
          results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
        });
      }
      expect(state.rounds).toHaveLength(3);
      expect(state.currentRoundIndex).toBe(2);

      // Delete all 3 one by one
      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.rounds).toHaveLength(2);
      expect(state.currentRoundIndex).toBe(1);

      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.rounds).toHaveLength(1);
      expect(state.currentRoundIndex).toBe(0);

      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.rounds).toHaveLength(0);
      expect(state.currentRoundIndex).toBe(-1);

      // No more to delete
      const result = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(result).toBe(state);
    });

    it('undo after multiple rounds restores to correct state', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Play 2 rounds
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 3 },
          { playerId: 'p2', bid: 2 },
          { playerId: 'p3', bid: 0 },
        ],
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 3 },
          { playerId: 'p2', result: 2 },
          { playerId: 'p3', result: 0 },
        ],
      });
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 1 },
          { playerId: 'p2', bid: 4 },
          { playerId: 'p3', bid: 1 },
        ],
        dealerId: 'p2',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 1 },
          { playerId: 'p2', result: 4 },
          { playerId: 'p3', result: 1 },
        ],
      });
      expect(state.rounds).toHaveLength(2);
      expect(state.currentRoundIndex).toBe(1);

      // Undo last round
      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });
      expect(state.rounds).toHaveLength(1);
      expect(state.currentRoundIndex).toBe(0);
      expect(state.rounds[0].phase).toBe('completed');
      expect(state.rounds[0].playerData[0].score).toBe(30);
    });
  });

  describe('REORDER_PLAYERS', () => {
    it('swaps player positions', () => {
      const state = applyActions(createTestState({ players: testPlayers }), [
        { type: 'REORDER_PLAYERS', fromIndex: 0, toIndex: 2 },
      ]);

      expect(state.players[0].id).toBe('p2');
      expect(state.players[1].id).toBe('p3');
      expect(state.players[2].id).toBe('p1');
    });
  });

  describe('RESET_GAME', () => {
    it('returns to initialState and clears localStorage', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Manually save so there's something in localStorage
      localStorage.setItem('management-score-pad-active', state.gameId!);
      localStorage.setItem(`management-score-pad-${state.gameId}`, JSON.stringify(state));

      state = appReducer(state, { type: 'RESET_GAME' });

      expect(state).toEqual(initialState);
      expect(localStorage.getItem('management-score-pad-active')).toBeNull();
    });
  });

  describe('LOAD_STATE', () => {
    it('replaces entire state', () => {
      const savedState = createTestState({
        gameId: 'loaded-game',
        gamePhase: 'playing',
        players: testPlayers,
        totalGames: 33,
      });

      const state = appReducer(initialState, { type: 'LOAD_STATE', state: savedState });

      expect(state.gameId).toBe('loaded-game');
      expect(state.gamePhase).toBe('playing');
      expect(state.players).toEqual(testPlayers);
    });
  });

  describe('multiple rounds flow', () => {
    it('play 3 full rounds and verify state after each', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Round 1: cardCount=17, trump=spades
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 3 },
          { playerId: 'p2', bid: 2 },
          { playerId: 'p3', bid: 0 },
        ],
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 3 },
          { playerId: 'p2', result: 2 },
          { playerId: 'p3', result: 0 },
        ],
      });
      expect(state.rounds).toHaveLength(1);
      expect(state.rounds[0].phase).toBe('completed');
      expect(state.rounds[0].playerData[0].score).toBe(30);
      expect(state.rounds[0].playerData[1].score).toBe(20);
      expect(state.rounds[0].playerData[2].score).toBe(10);

      // Round 2: cardCount=16, trump=hearts
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 0 },
          { playerId: 'p2', bid: 4 },
          { playerId: 'p3', bid: 1 },
        ],
        dealerId: 'p2',
      });
      expect(state.currentRoundIndex).toBe(1);
      expect(state.rounds[1].cardCount).toBe(16);
      expect(state.rounds[1].trump).toBe('hearts');

      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 0 },
          { playerId: 'p2', result: 4 },
          { playerId: 'p3', result: 2 },
        ],
      });
      expect(state.rounds[1].playerData[0].score).toBe(10);
      expect(state.rounds[1].playerData[1].score).toBe(40);
      expect(state.rounds[1].playerData[2].score).toBe(0);

      // Round 3: cardCount=15, trump=clubs
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 5 },
          { playerId: 'p2', bid: 0 },
          { playerId: 'p3', bid: 2 },
        ],
        dealerId: 'p3',
      });
      expect(state.rounds[2].cardCount).toBe(15);
      expect(state.rounds[2].trump).toBe('clubs');

      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 5 },
          { playerId: 'p2', result: 1 },
          { playerId: 'p3', result: 2 },
        ],
      });
      expect(state.rounds).toHaveLength(3);
      expect(state.rounds[2].playerData[0].score).toBe(50);
      expect(state.rounds[2].playerData[1].score).toBe(0);
      expect(state.rounds[2].playerData[2].score).toBe(20);
    });
  });

  describe('round details data (play-by-play)', () => {
    it('completed round has all fields needed for details view', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 3 },
          { playerId: 'p2', bid: 5 },
          { playerId: 'p3', bid: 0 },
        ],
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 3 },
          { playerId: 'p2', result: 2 },
          { playerId: 'p3', result: 0 },
        ],
      });

      const round = state.rounds[0];
      expect(round.phase).toBe('completed');
      expect(round.gameNumber).toBe(1);
      expect(round.cardCount).toBe(17);
      expect(round.trump).toBe('spades');

      // Each player has bid, result, score, and dealer flag
      const p1 = round.playerData.find((p) => p.playerId === 'p1')!;
      expect(p1.bid).toBe(3);
      expect(p1.result).toBe(3);
      expect(p1.score).toBe(30); // matched
      expect(p1.isDealer).toBe(true);

      const p2 = round.playerData.find((p) => p.playerId === 'p2')!;
      expect(p2.bid).toBe(5);
      expect(p2.result).toBe(2);
      expect(p2.score).toBe(0); // missed
      expect(p2.isDealer).toBe(false);

      const p3 = round.playerData.find((p) => p.playerId === 'p3')!;
      expect(p3.bid).toBe(0);
      expect(p3.result).toBe(0);
      expect(p3.score).toBe(10); // nil bid matched
      expect(p3.isDealer).toBe(false);
    });

    it('cumulative scores are correct across multiple rounds', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Round 1: p1=30, p2=0, p3=10
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 3 },
          { playerId: 'p2', bid: 2 },
          { playerId: 'p3', bid: 0 },
        ],
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 3 },
          { playerId: 'p2', result: 1 },
          { playerId: 'p3', result: 0 },
        ],
      });

      // Round 2: p1=10, p2=40, p3=0
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: [
          { playerId: 'p1', bid: 0 },
          { playerId: 'p2', bid: 4 },
          { playerId: 'p3', bid: 1 },
        ],
        dealerId: 'p2',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 0 },
          { playerId: 'p2', result: 4 },
          { playerId: 'p3', result: 2 },
        ],
      });

      // Verify individual round scores
      expect(state.rounds[0].playerData[0].score).toBe(30);
      expect(state.rounds[1].playerData[0].score).toBe(10);

      // Verify cumulative via getCumulativeScore

      expect(getCumulativeScore(state.rounds, 'p1', 0)).toBe(30);
      expect(getCumulativeScore(state.rounds, 'p1', 1)).toBe(40);
      expect(getCumulativeScore(state.rounds, 'p2', 0)).toBe(0);
      expect(getCumulativeScore(state.rounds, 'p2', 1)).toBe(40);
      expect(getCumulativeScore(state.rounds, 'p3', 0)).toBe(10);
      expect(getCumulativeScore(state.rounds, 'p3', 1)).toBe(10);
    });

    it('deleting a round recalculates cumulative correctly', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Play 2 rounds
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 2 })),
        dealerId: 'p1',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 2 },
          { playerId: 'p2', result: 2 },
          { playerId: 'p3', result: 2 },
        ],
      });
      state = appReducer(state, {
        type: 'START_ROUND',
        bids: testPlayers.map((p) => ({ playerId: p.id, bid: 3 })),
        dealerId: 'p2',
      });
      state = appReducer(state, {
        type: 'COMPLETE_ROUND',
        results: [
          { playerId: 'p1', result: 3 },
          { playerId: 'p2', result: 3 },
          { playerId: 'p3', result: 3 },
        ],
      });

      // Before delete: round 1=20, round 2=30, cumulative at 1=50
      expect(getCumulativeScore(state.rounds, 'p1', 1)).toBe(50);

      // Delete round 2
      state = appReducer(state, { type: 'UNDO_LAST_ROUND' });

      // After delete: only round 1 remains, cumulative at 0=20
      expect(getCumulativeScore(state.rounds, 'p1', 0)).toBe(20);
      expect(state.rounds).toHaveLength(1);
    });

    it('each round stores correct trump and card count for details', () => {
      let state = applyActions(createTestState(), [
        { type: 'SET_PLAYERS', players: testPlayers },
        { type: 'START_GAME' },
      ]);

      // Play 3 rounds
      for (let i = 0; i < 3; i++) {
        state = appReducer(state, {
          type: 'START_ROUND',
          bids: testPlayers.map((p) => ({ playerId: p.id, bid: 1 })),
          dealerId: testPlayers[i].id,
        });
        state = appReducer(state, {
          type: 'COMPLETE_ROUND',
          results: testPlayers.map((p) => ({ playerId: p.id, result: 1 })),
        });
      }

      // Trump rotates: spades, hearts, clubs, diamonds
      expect(state.rounds[0].trump).toBe('spades');
      expect(state.rounds[1].trump).toBe('hearts');
      expect(state.rounds[2].trump).toBe('clubs');

      // Card count decreases: 17, 16, 15
      expect(state.rounds[0].cardCount).toBe(17);
      expect(state.rounds[1].cardCount).toBe(16);
      expect(state.rounds[2].cardCount).toBe(15);

      // Game numbers
      expect(state.rounds[0].gameNumber).toBe(1);
      expect(state.rounds[1].gameNumber).toBe(2);
      expect(state.rounds[2].gameNumber).toBe(3);
    });
  });
});

describe('game mode', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const inProgressRound = () => ({
    gameIndex: 0,
    gameNumber: 1,
    cardCount: 17,
    trump: 'spades' as const,
    phase: 'in_progress' as const,
    playerData: [
      { playerId: 'p1', bid: 3, result: null, score: null, isDealer: true },
      { playerId: 'p2', bid: 0, result: null, score: null, isDealer: false },
      { playerId: 'p3', bid: 2, result: null, score: null, isDealer: false },
    ],
  });

  it('initialState defaults to classic', () => {
    expect(initialState.gameMode).toBe('classic');
  });

  it('SET_GAME_MODE switches the mode', () => {
    const state = appReducer(createTestState(), { type: 'SET_GAME_MODE', mode: 'advance' });
    expect(state.gameMode).toBe('advance');
  });

  it('SET_GAME_MODE with the current mode returns the same state reference', () => {
    const state = createTestState({ gameMode: 'advance' });
    expect(appReducer(state, { type: 'SET_GAME_MODE', mode: 'advance' })).toBe(state);
  });

  it('SET_GAME_MODE persists the choice for future sessions', () => {
    appReducer(createTestState(), { type: 'SET_GAME_MODE', mode: 'advance' });
    expect(localStorage.getItem('management-score-pad-mode')).toBe('advance');
  });

  it('SET_GAME_MODE re-scores completed rounds under the new mode', () => {
    let state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound()],
    });
    state = appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: [
        { playerId: 'p1', result: 3 },
        { playerId: 'p2', result: 0 },
        { playerId: 'p3', result: 1 },
      ],
    });
    // Classic: 30, 10, 0
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([30, 10, 0]);

    state = appReducer(state, { type: 'SET_GAME_MODE', mode: 'advance' });
    // Advance: 10 + 5×3 = 25, 10, 0
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([25, 10, 0]);

    state = appReducer(state, { type: 'SET_GAME_MODE', mode: 'classic' });
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([30, 10, 0]);
  });

  it('SET_GAME_MODE leaves in-progress rounds unscored', () => {
    const state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound()],
    });
    const result = appReducer(state, { type: 'SET_GAME_MODE', mode: 'advance' });
    expect(result.rounds[0].phase).toBe('in_progress');
    expect(result.rounds[0].playerData.every((p) => p.score === null)).toBe(true);
  });

  it('COMPLETE_ROUND scores with advance rules when gameMode is advance', () => {
    let state = createTestState({
      gameId: 'g1',
      gameMode: 'advance',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound()],
    });
    state = appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: [
        { playerId: 'p1', result: 3 },
        { playerId: 'p2', result: 0 },
        { playerId: 'p3', result: 1 },
      ],
    });
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([25, 10, 0]);
  });

  it('COMPLETE_ROUND scores with pro rules when gameMode is pro', () => {
    let state = createTestState({
      gameId: 'g1',
      gameMode: 'pro',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound()],
    });
    state = appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: [
        { playerId: 'p1', result: 3 },
        { playerId: 'p2', result: 2 },
        { playerId: 'p3', result: 3 },
      ],
    });
    // p1 met bid 3 → 25; p2 missed nil by 2 → −10; p3 missed bid 2 by 1 → −5
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([25, -10, -5]);
  });

  it('SET_GAME_MODE re-scores completed rounds with pro negative marking', () => {
    let state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17, 16],
      currentRoundIndex: 0,
      rounds: [inProgressRound()],
    });
    state = appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: [
        { playerId: 'p1', result: 3 },
        { playerId: 'p2', result: 1 },
        { playerId: 'p3', result: 3 },
      ],
    });
    // Classic: p1 met bid 3 → 30; p2 missed nil → 0; p3 missed bid 2 → 0
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([30, 0, 0]);

    state = appReducer(state, { type: 'SET_GAME_MODE', mode: 'pro' });
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([25, -5, -5]);

    state = appReducer(state, { type: 'SET_GAME_MODE', mode: 'classic' });
    expect(state.rounds[0].playerData.map((p) => p.score)).toEqual([30, 0, 0]);
  });

  it('SET_GAME_MODE refreshes the history entry when the game is already complete', () => {
    let state = createTestState({
      gameId: 'g1',
      gamePhase: 'playing',
      players: testPlayers,
      cardSequence: [17],
      totalGames: 1,
      currentRoundIndex: 0,
      rounds: [inProgressRound()],
    });
    state = appReducer(state, {
      type: 'COMPLETE_ROUND',
      results: [
        { playerId: 'p1', result: 3 },
        { playerId: 'p2', result: 1 },
        { playerId: 'p3', result: 3 },
      ],
    });
    const readHistoryScores = () =>
      JSON.parse(localStorage.getItem('management-score-pad-history') ?? '[]')[0]?.players.map(
        (p: { score: number }) => p.score,
      );
    // The only play is also the last one, so it counts double.
    expect(readHistoryScores()).toEqual([60, 0, 0]);

    state = appReducer(state, { type: 'SET_GAME_MODE', mode: 'pro' });
    expect(readHistoryScores()).toEqual([50, -10, -10]);
  });

  it('START_GAME keeps the chosen game mode', () => {
    const state = applyActions(createTestState({ gameMode: 'advance' }), [
      { type: 'SET_PLAYERS', players: testPlayers },
      { type: 'START_GAME' },
    ]);
    expect(state.gameMode).toBe('advance');
  });

  it('RESET_GAME preserves the game mode for the next game', () => {
    let state = applyActions(createTestState({ gameMode: 'advance' }), [
      { type: 'SET_PLAYERS', players: testPlayers },
      { type: 'START_GAME' },
    ]);
    state = appReducer(state, { type: 'RESET_GAME' });
    expect(state.gameMode).toBe('advance');
    expect(state.gamePhase).toBe('setup');
    expect(state.players).toEqual([]);
  });

  it.each<[GameMode, number[], number[]]>([
    ['advance', [13, 0, 10], [25, 0, 10]],
    ['pro', [13, -2, 10], [25, -5, 10]],
  ])(
    'LOAD_STATE moves an unfinished %s game to the current rules, but not a finished one',
    (gameMode, old, current) => {
      const rounds = [
        { ...completedRound, playerData: completedRound.playerData.map((pd, i) => ({ ...pd, score: old[i] })) },
      ];
      const saved = createTestState({ gameMode, players: testPlayers, rounds });
      const loadedScores = (totalGames: number) =>
        appReducer(initialState, { type: 'LOAD_STATE', state: { ...saved, totalGames } }).rounds[0].playerData.map(
          (pd) => pd.score,
        );
      expect(loadedScores(33)).toEqual(current);
      expect(loadedScores(1)).toEqual(old);
    },
  );

  it('LOAD_STATE defaults a missing gameMode to classic (pre-game-mode saves)', () => {
    const { gameMode: _omitted, ...legacy } = createTestState({ gameId: 'legacy', gamePhase: 'playing' });
    const state = appReducer(initialState, { type: 'LOAD_STATE', state: legacy as AppState });
    expect(state.gameMode).toBe('classic');
  });

  it('LOAD_STATE keeps a stored advance mode', () => {
    const saved = createTestState({ gameId: 'adv', gamePhase: 'playing', gameMode: 'advance' });
    const state = appReducer(initialState, { type: 'LOAD_STATE', state: saved });
    expect(state.gameMode).toBe('advance');
  });

  it('LOAD_STATE overrides a selected advance mode with the loaded game’s classic mode', () => {
    const current = createTestState({ gameMode: 'advance' });
    const saved = createTestState({ gameId: 'restored', gamePhase: 'playing', gameMode: 'classic' });
    const state = appReducer(current, { type: 'LOAD_STATE', state: saved });
    expect(state.gameMode).toBe('classic');
  });

  it('LOAD_STATE overrides a selected classic mode with the loaded game’s advance mode', () => {
    const current = createTestState({ gameMode: 'classic' });
    const saved = createTestState({ gameId: 'restored', gamePhase: 'playing', gameMode: 'advance' });
    const state = appReducer(current, { type: 'LOAD_STATE', state: saved });
    expect(state.gameMode).toBe('advance');
  });

  it('LOAD_STATE of a legacy save overrides a selected advance mode with classic', () => {
    const current = createTestState({ gameMode: 'advance' });
    const { gameMode: _omitted, ...legacy } = createTestState({ gameId: 'legacy', gamePhase: 'playing' });
    const state = appReducer(current, { type: 'LOAD_STATE', state: legacy as AppState });
    expect(state.gameMode).toBe('classic');
  });
});

describe('EDIT_ROUND', () => {
  const HISTORY_KEY = 'management-score-pad-history';
  const readHistory = () => JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
  const play = (bids: number[], results: number[]): Parameters<typeof applyActions>[1] => [
    { type: 'START_ROUND', bids: bids.map((bid, i) => ({ playerId: `p${i + 1}`, bid })), dealerId: 'p1' },
    { type: 'COMPLETE_ROUND', results: results.map((result, i) => ({ playerId: `p${i + 1}`, result })) },
  ];
  const plays = (bids: number[], results: number[]) =>
    bids.map((bid, i) => ({ playerId: `p${i + 1}`, bid, result: results[i] }));
  const totals = (state: AppState) =>
    state.players.map((p) => getCumulativeScore(state.rounds, p.id, state.rounds.length - 1));

  const startGame = (overrides: Partial<AppState> = {}) =>
    applyActions(createTestState(overrides), [{ type: 'SET_PLAYERS', players: testPlayers }, { type: 'START_GAME' }]);

  beforeEach(() => {
    localStorage.clear();
  });

  it('corrects an early round and every total after it, leaving the other rounds alone', () => {
    const before = applyActions(startGame(), [
      ...play([5, 5, 5], [5, 5, 7]),
      ...play([4, 4, 6], [4, 4, 8]),
      ...play([3, 3, 3], [3, 3, 9]),
    ]);
    expect(totals(before)).toEqual([120, 120, 0]);

    const after = appReducer(before, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([5, 4, 7], [5, 5, 7]) });
    expect(after.rounds[0].playerData.map((pd) => pd.score)).toEqual([50, 0, 70]);
    expect(totals(after)).toEqual([120, 70, 70]);
    expect(after.rounds.slice(1)).toEqual(before.rounds.slice(1));
    expect(after.currentRoundIndex).toBe(before.currentRoundIndex);
  });

  it('keeps the dealer, cards and trump of the round', () => {
    const before = applyActions(startGame(), play([5, 5, 5], [5, 5, 7]));
    const after = appReducer(before, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([1, 2, 3], [1, 2, 14]) });
    const { playerData: _before, ...roundBefore } = before.rounds[0];
    const { playerData, ...roundAfter } = after.rounds[0];
    expect(roundAfter).toEqual(roundBefore);
    expect(playerData.map((pd) => pd.isDealer)).toEqual([true, false, false]);
  });

  it('scores the correction in the mode the game is played in', () => {
    const before = applyActions(startGame({ gameMode: 'pro' }), play([5, 5, 5], [5, 5, 7]));
    const after = appReducer(before, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([5, 4, 0], [5, 5, 7]) });
    expect(after.rounds[0].playerData.map((pd) => pd.score)).toEqual([35, -5, -35]);
  });

  it('updates the streak bonuses of later plays', () => {
    const before = applyActions(startGame({ gameMode: 'pro' }), [
      ...play([5, 5, 5], [5, 5, 7]),
      ...play([4, 4, 6], [4, 4, 8]),
      ...play([3, 3, 3], [3, 3, 9]),
    ]);
    expect(before.rounds[2].playerData.map((pd) => pd.score)).toEqual([35, 35, -30]);

    const after = appReducer(before, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([5, 4, 5], [5, 5, 7]) });
    expect(after.rounds[2].playerData.map((pd) => pd.score)).toEqual([35, 25, -30]);
  });

  it('can be done while a later play is in progress', () => {
    const before = applyActions(startGame(), [
      ...play([5, 5, 5], [5, 5, 7]),
      { type: 'START_ROUND', bids: [{ playerId: 'p1', bid: 2 }], dealerId: 'p2' },
    ]);
    const after = appReducer(before, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([5, 5, 7], [5, 5, 7]) });
    expect(after.rounds[0].playerData[2].score).toBe(70);
    expect(after.rounds[1]).toEqual(before.rounds[1]);
  });

  it('ignores a round that is not completed or does not exist', () => {
    const state = appReducer(startGame(), { type: 'START_ROUND', bids: [], dealerId: 'p1' });
    for (const roundIndex of [-1, 0, 5]) {
      expect(appReducer(state, { type: 'EDIT_ROUND', roundIndex, plays: plays([1, 1, 1], [1, 1, 15]) })).toBe(state);
    }
  });

  it('corrects the winner in the history of a finished game without changing the day it was played', () => {
    const finished = applyActions({ ...startGame(), totalGames: 1 }, play([5, 5, 5], [5, 5, 7]));
    expect(readHistory()[0].winnerNames).toEqual(['Alice', 'Bob']);
    const playedAt = '2026-01-02T03:04:05.000Z';
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ ...readHistory()[0], completedAt: playedAt }]));

    appReducer(finished, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([5, 5, 7], [5, 5, 7]) });
    expect(readHistory()).toHaveLength(1);
    expect(readHistory()[0]).toMatchObject({ winnerNames: ['Charlie'], completedAt: playedAt });
  });

  it('adds nothing to the history while the game is still going', () => {
    const state = applyActions(startGame(), play([5, 5, 5], [5, 5, 7]));
    appReducer(state, { type: 'EDIT_ROUND', roundIndex: 0, plays: plays([5, 5, 7], [5, 5, 7]) });
    expect(readHistory()).toEqual([]);
  });
});

describe('Power Plays', () => {
  const start = (gameMode: GameMode) =>
    applyActions(createTestState({ gameMode }), [
      { type: 'SET_PLAYERS', players: testPlayers },
      { type: 'START_GAME' },
    ]);
  const bids = testPlayers.map((p) => ({ playerId: p.id, bid: 2 }));
  const results = testPlayers.map((p) => ({ playerId: p.id, result: 2 }));
  const firstScore = (state: AppState) => state.rounds[0].playerData[0].score;

  it('are picked when a game starts, and again for a rematch', () => {
    const game = start('classic');
    expect(game.powerPlays).toEqual([31, 30, 29]);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(appReducer(game, { type: 'START_GAME' }).powerPlays).toEqual([24, 0, 1]);
  });

  it('stay the same when the mode changes, which only changes how many count', () => {
    const played = applyActions({ ...start('classic'), powerPlays: [31, 0, 1] }, [
      { type: 'START_ROUND', bids, dealerId: 'p1' },
      { type: 'COMPLETE_ROUND', results },
    ]);
    expect(firstScore(played)).toBe(20);

    const advance = appReducer(played, { type: 'SET_GAME_MODE', mode: 'advance' });
    expect(firstScore(advance)).toBe(40);
    expect(advance.powerPlays).toEqual(played.powerPlays);
    expect(firstScore(appReducer(advance, { type: 'SET_GAME_MODE', mode: 'classic' }))).toBe(20);
  });

  it('are never added to a game saved before they existed', () => {
    const { powerPlays: _omitted, ...older } = start('pro');
    const state = appReducer(createTestState(), { type: 'LOAD_STATE', state: older as AppState });
    expect(state.powerPlays).toEqual([]);
  });
});
