import { forwardRef, useEffect, useRef } from 'react';

import { useAppContext } from '../../context/AppContext.tsx';
import { getCumulativeScore, getDoubleReason } from '../../lib/scoreCalculation.ts';
import type { GameRound, Player } from '../../types/index.ts';
import { GameModeToggle } from '../shared/GameModeToggle.tsx';
import AddPlayerInline from './AddPlayerInline.tsx';
import GameStatsPanel from './GameStatsPanel.tsx';
import ScoreboardHeader from './ScoreboardHeader.tsx';
import ScoreboardRow from './ScoreboardRow.tsx';
import SeatingChart from './SeatingChart.tsx';

interface ScoreboardProps {
  players: Player[];
  rounds: GameRound[];
  onInProgressPlayClick?: () => void;
  onCompletedPlayClick?: (roundIndex: number) => void;
  onUndoLastRound?: () => void;
}

function getLastCompletedIndex(rounds: GameRound[]): number {
  for (let i = rounds.length - 1; i >= 0; i--) {
    if (rounds[i].phase === 'completed') return i;
  }
  return -1;
}

function getLeaderIds(players: Player[], rounds: GameRound[], lastCompletedIndex: number): Set<string> {
  if (lastCompletedIndex < 0) return new Set();
  const scores = players.map((p) => getCumulativeScore(rounds, p.id, lastCompletedIndex));
  const max = Math.max(...scores);
  if (max <= 0) return new Set();
  return new Set(players.filter((_, i) => scores[i] === max).map((p) => p.id));
}

const Scoreboard = forwardRef<HTMLTableElement, ScoreboardProps>(function Scoreboard(
  { players, rounds, onInProgressPlayClick, onCompletedPlayClick, onUndoLastRound },
  ref,
) {
  const { state } = useAppContext();
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastRowRef = useRef<HTMLTableRowElement>(null);
  const lastCompletedIndex = getLastCompletedIndex(rounds);
  const leaderIds = getLeaderIds(players, rounds, lastCompletedIndex);
  const activeIndex = rounds.findIndex((r) => r.phase === 'in_progress');

  // Once a play is completed the insights below it come into view, but never at the cost of the latest scores.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the active round changes
  useEffect(() => {
    if (!scrollRef.current || !lastRowRef.current) return;
    if (activeIndex < 0) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    lastRowRef.current.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, rounds.length]);

  return (
    // Positioned, so screen-reader-only labels scroll with it instead of stretching the page.
    <div ref={scrollRef} className={`relative flex-1 overflow-auto ${rounds.length === 0 ? 'flex flex-col' : ''}`}>
      <table
        ref={ref}
        id="scoreboard"
        className="w-full table-fixed border-collapse"
        // Columns shrink to fit the screen, down to the width one score needs. Past that the table scrolls sideways.
        style={{ minWidth: `calc(49px + ${players.length} * 3.25rem)` }}
      >
        <caption className="sr-only">Scoreboard showing player bids, results, and scores across rounds</caption>
        <ScoreboardHeader players={players} rounds={rounds} />
        <tbody>
          {rounds.map((round, index) => (
            <ScoreboardRow
              key={round.gameIndex}
              ref={index === rounds.length - 1 ? lastRowRef : undefined}
              round={round}
              players={players}
              leaderIds={leaderIds}
              gameMode={state.gameMode}
              doubleReason={getDoubleReason(round.gameIndex, state)}
              onPlayCardClick={
                round.phase === 'in_progress'
                  ? onInProgressPlayClick
                  : round.phase === 'completed' && onCompletedPlayClick
                    ? () => onCompletedPlayClick(index)
                    : undefined
              }
              onUndo={index === lastCompletedIndex ? onUndoLastRound : undefined}
            />
          ))}
        </tbody>
      </table>
      {rounds.length > 0 && <GameStatsPanel players={players} rounds={rounds} />}
      {rounds.length === 0 && (
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="text-gray-700">No plays yet. Start the first play!</div>
            <SeatingChart players={players} />
            <AddPlayerInline />
            <div className="mt-3 hidden text-sm text-gray-700 pointer-coarse:block">
              Drag the handles to seat players clockwise.
            </div>
            <div className="mt-3 text-sm text-gray-700 pointer-coarse:hidden">
              Use the <span className="inline-block rounded bg-gray-100 px-1.5 font-medium text-gray-700">&larr;</span>{' '}
              <span className="inline-block rounded bg-gray-100 px-1.5 font-medium text-gray-700">&rarr;</span> arrows
              to reorder players in clockwise seating order.
            </div>
            <div className="mt-4 flex items-start justify-center gap-2 text-sm text-gray-700">
              Game mode: <GameModeToggle showHint />
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default Scoreboard;
