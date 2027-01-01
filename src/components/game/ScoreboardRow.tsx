import { forwardRef } from 'react';

import type { DoubleReason } from '../../lib/scoreCalculation.ts';
import type { GameMode, GameRound, Player } from '../../types/index.ts';
import { TrashIcon } from '../shared/Icons.tsx';
import { Tooltip } from '../shared/Tooltip.tsx';
import PlayCard from './PlayCard.tsx';
import PlayScore from './PlayScore.tsx';
import { DoublePointsTag } from './ScoreTags.tsx';

interface ScoreboardRowProps {
  round: GameRound;
  players: Player[];
  leaderIds?: Set<string>;
  gameMode: GameMode;
  doubleReason: DoubleReason | null;
  onPlayCardClick?: () => void;
  onUndo?: () => void;
}

const ScoreboardRow = forwardRef<HTMLTableRowElement, ScoreboardRowProps>(function ScoreboardRow(
  { round, players, leaderIds, gameMode, doubleReason, onPlayCardClick, onUndo },
  ref,
) {
  const isPowerPlay = doubleReason === 'power-play';

  return (
    <tr
      ref={ref}
      // The scroll margin leaves room for the sticky header row.
      className={`scroll-mt-20 ${round.phase === 'in_progress' ? 'animate-pulse ring-2 ring-amber-400 ring-inset' : ''}`}
    >
      <td
        className={`sticky left-0 z-10 w-[49px] border border-gray-200 bg-gray-100 ${onUndo ? 'overflow-visible' : ''} ${onPlayCardClick ? 'cursor-pointer' : ''}`}
        onClick={onPlayCardClick}
        onKeyDown={
          onPlayCardClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') onPlayCardClick();
              }
            : undefined
        }
        role={onPlayCardClick ? 'button' : undefined}
        tabIndex={onPlayCardClick ? 0 : undefined}
        aria-label={
          onPlayCardClick ? `View play ${round.gameNumber} details${isPowerPlay ? ', Power Play' : ''}` : undefined
        }
      >
        <div className="relative flex items-center justify-center p-1">
          {onPlayCardClick ? (
            <Tooltip text={round.phase === 'in_progress' ? 'View play details (P)' : 'View play details'}>
              <PlayCard
                cardCount={round.cardCount}
                trump={round.trump}
                size="sm"
                highlight={round.phase === 'in_progress'}
                isPowerPlay={isPowerPlay}
              />
            </Tooltip>
          ) : (
            <PlayCard
              cardCount={round.cardCount}
              trump={round.trump}
              size="sm"
              highlight={round.phase === 'in_progress'}
              isPowerPlay={isPowerPlay}
            />
          )}
          {doubleReason === 'last-play' && (
            <DoublePointsTag reason={doubleReason} className="absolute bottom-0 left-0" />
          )}
          {/* Too small a cell for two finger-sized targets: on touch, delete lives in the details popup instead. */}
          {onUndo && (
            <Tooltip text="Delete this play (Shift+D)">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUndo();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    onUndo();
                  }
                }}
                className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600 pointer-coarse:hidden"
                aria-label={`Delete play ${round.gameNumber}`}
              >
                <TrashIcon className="h-3 w-3" />
              </button>
            </Tooltip>
          )}
        </div>
      </td>
      {players.map((player) => {
        const pd = round.playerData.find((d) => d.playerId === player.id);
        if (!pd) return <td key={player.id} className="border border-gray-200" />;
        return (
          <PlayScore
            key={player.id}
            playerData={pd}
            phase={round.phase}
            gameMode={gameMode}
            doubleReason={doubleReason}
            isLeader={leaderIds?.has(player.id)}
          />
        );
      })}
    </tr>
  );
});

export default ScoreboardRow;
