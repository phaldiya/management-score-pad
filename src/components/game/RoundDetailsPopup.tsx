import { useEffect } from 'react';

import { getCumulativeScore } from '../../lib/scoreCalculation.ts';
import type { GameRound, Player } from '../../types/index.ts';
import { CheckIcon, CrossIcon, PencilIcon, TrashIcon } from '../shared/Icons.tsx';
import PlayerAvatar from '../shared/PlayerAvatar.tsx';
import { Popup, PopupBody, PopupFooter, PopupHeader } from '../shared/Popup.tsx';
import PlayCard from './PlayCard.tsx';
import { DoublePointsTag, StreakBonusTag } from './ScoreTags.tsx';

interface RoundDetailsPopupProps {
  round: GameRound;
  rounds: GameRound[];
  players: Player[];
  isDouble: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete?: () => void;
}

export default function RoundDetailsPopup({
  round,
  rounds,
  players,
  isDouble,
  onClose,
  onEdit,
  onDelete,
}: RoundDetailsPopupProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <Popup labelledBy="round-details-title" className="max-w-[min(28rem,calc(100vw-40px))]">
      <PopupHeader onClose={onClose}>
        <div className="flex items-center gap-2.5">
          <PlayCard cardCount={round.cardCount} trump={round.trump} size="xs" />
          <h2 id="round-details-title" className="leading-tight">
            <span className="block text-lg font-bold text-gray-900">Details</span>
            <span className="block text-xs font-normal text-gray-500">
              Play {round.gameNumber} &middot; {round.cardCount} {round.cardCount === 1 ? 'card' : 'cards'}
              {isDouble && <DoublePointsTag className="ml-1.5" />}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit play ${round.gameNumber}`}
          className="mr-2 ml-auto flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1 text-sm font-medium text-gray-700 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400"
        >
          <PencilIcon className="h-4 w-4" />
          Edit
        </button>
      </PopupHeader>

      <PopupBody>
        <div className="short:gap-y-1 grid grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] items-center gap-x-1.5 gap-y-2 sm:gap-x-3">
          <div className="col-span-5 grid grid-cols-subgrid px-2 text-xs">
            <span className="font-semibold tracking-wider text-gray-500 uppercase">Player</span>
            <span className="text-center font-semibold tracking-wider text-gray-500 uppercase">Bid</span>
            <span className="text-center font-semibold tracking-wider text-gray-500 uppercase">Won</span>
            <span className="text-center font-semibold tracking-wider text-gray-500 uppercase">Score</span>
            <span className="text-center font-semibold tracking-wider text-gray-500 uppercase">Total</span>
          </div>

          {players.map((player) => {
            const pd = round.playerData.find((d) => d.playerId === player.id);
            if (!pd) return null;
            const matched = pd.bid === pd.result;
            const cumulative = getCumulativeScore(rounds, player.id, round.gameIndex);

            return (
              <div
                key={player.id}
                className={`short:py-1 col-span-5 grid grid-cols-subgrid items-center rounded-lg px-2 py-2 ${matched ? 'bg-green-50' : 'bg-red-50'}`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <PlayerAvatar avatar={player.avatar} name={player.name} size="xs" />
                  <span className="truncate text-sm font-medium text-gray-900">{player.name}</span>
                  {pd.isDealer && (
                    <img src={`${import.meta.env.BASE_URL}dealer.png`} alt="Dealer" className="h-4 w-4 shrink-0" />
                  )}
                  {pd.bonus && <StreakBonusTag bonus={pd.bonus} className="rounded-full leading-3.5" />}
                </div>
                <span className="flex h-6 w-8 items-center justify-center justify-self-center rounded bg-blue-100 text-xs font-medium text-blue-700 dark:text-blue-300">
                  {pd.bid}
                </span>
                <span className="flex h-6 w-8 items-center justify-center justify-self-center rounded bg-gray-100 text-xs font-medium text-gray-700">
                  {pd.result}
                </span>
                <span
                  className={`flex h-6 w-12 items-center justify-center gap-0.5 justify-self-center rounded text-sm font-bold ${matched ? 'text-green-700 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}
                >
                  {matched ? <CheckIcon className="h-3 w-3 shrink-0" /> : <CrossIcon className="h-3 w-3 shrink-0" />}
                  {pd.score}
                </span>
                <span className="flex h-6 w-10 items-center justify-center justify-self-center text-xs font-medium text-gray-600">
                  {cumulative}
                </span>
              </div>
            );
          })}
        </div>
      </PopupBody>
      {onDelete && (
        <PopupFooter className="hidden pointer-coarse:block">
          <button
            type="button"
            onClick={onDelete}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 py-2 font-medium text-red-600 hover:bg-red-50 dark:text-red-400"
          >
            <TrashIcon className="h-4 w-4" />
            Delete This Play
          </button>
        </PopupFooter>
      )}
    </Popup>
  );
}
