import { type FormEvent, useState } from 'react';

import { vibrateOnTap } from '../../lib/haptics.ts';
import type { GameRound, Player, RoundPlay } from '../../types/index.ts';
import PlayerAvatar from '../shared/PlayerAvatar.tsx';
import { Popup, PopupBody, PopupFooter, PopupHeader } from '../shared/Popup.tsx';
import PlayCard from './PlayCard.tsx';
import Stepper from './Stepper.tsx';

interface EditRoundPopupProps {
  round: GameRound;
  players: Player[];
  onSave: (plays: RoundPlay[]) => void;
  onClose: () => void;
}

interface TotalLineProps {
  label: string;
  total: number;
  cardCount: number;
  error: string | false;
}

function TotalLine({ label, total, cardCount, error }: TotalLineProps) {
  return (
    <p className={error ? 'text-red-600 dark:text-red-400' : 'text-gray-600'}>
      {label}: {total} / {cardCount} {error && `(${error})`}
    </p>
  );
}

export default function EditRoundPopup({ round, players, onSave, onClose }: EditRoundPopupProps) {
  const { cardCount } = round;
  const [plays, setPlays] = useState<RoundPlay[]>(() =>
    round.playerData.map(({ playerId, bid, result }) => ({ playerId, bid, result: result ?? 0 })),
  );

  const adjust = (playerId: string, field: 'bid' | 'result', delta: number) => {
    const step = (play: RoundPlay) => Math.min(cardCount, Math.max(0, play[field] + delta));
    setPlays((current) => current.map((p) => (p.playerId === playerId ? { ...p, [field]: step(p) } : p)));
    if (plays.some((p) => p.playerId === playerId && step(p) !== p[field])) vibrateOnTap();
  };

  const totalBids = plays.reduce((sum, p) => sum + p.bid, 0);
  const totalResults = plays.reduce((sum, p) => sum + p.result, 0);
  const canSave = totalBids !== cardCount && totalResults === cardCount;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (canSave) onSave(plays);
  };

  return (
    <Popup
      labelledBy="edit-round-title"
      className="short:max-w-[min(40rem,calc(100vw-40px))] max-w-[min(32rem,calc(100vw-40px))]"
    >
      <PopupHeader onClose={onClose} closeTooltip="Close (Esc)">
        <div className="flex items-center gap-2.5">
          <PlayCard cardCount={cardCount} trump={round.trump} size="xs" />
          <h2 id="edit-round-title" className="leading-tight">
            <span className="block text-lg font-bold text-gray-900">Edit Play</span>
            <span className="block text-xs font-normal text-gray-500">
              Play {round.gameNumber} &middot; {cardCount} {cardCount === 1 ? 'card' : 'cards'}
            </span>
          </h2>
        </div>
      </PopupHeader>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
        <PopupBody className="short:pt-0 @container pt-0">
          {/* Narrow popups put the name above its two steppers, wide ones put all three on one line. */}
          <div className="grid grid-cols-2 gap-x-2 @md:grid-cols-[minmax(0,1fr)_auto_auto] @md:gap-x-4">
            <div className="bg-surface sticky top-0 z-10 col-span-full grid grid-cols-subgrid py-2 text-center text-xs font-semibold tracking-wider text-gray-500 uppercase">
              <span className="hidden text-left @md:block">Player</span>
              <span>Bid</span>
              <span>Won</span>
            </div>
            {players.map((player) => {
              const play = plays.find((p) => p.playerId === player.id);
              if (!play) return null;
              const isDealer = round.playerData.find((d) => d.playerId === player.id)?.isDealer;
              return (
                <div
                  key={player.id}
                  className="short:py-0.5 col-span-full grid grid-cols-subgrid items-center gap-y-1 py-1.5"
                >
                  <span className="col-span-2 flex min-w-0 items-center gap-1.5 text-sm text-gray-700 @md:col-span-1">
                    <PlayerAvatar avatar={player.avatar} name={player.name} size="xs" />
                    <span className="truncate">{player.name}</span>
                    {isDealer && (
                      <img src={`${import.meta.env.BASE_URL}dealer.png`} alt="Dealer" className="h-4 w-4 shrink-0" />
                    )}
                  </span>
                  {(['bid', 'result'] as const).map((field) => (
                    <div key={field} className="flex justify-center">
                      <Stepper
                        label={field}
                        playerName={player.name}
                        max={cardCount}
                        value={play[field]}
                        onAdjust={(delta) => adjust(player.id, field, delta)}
                        className="w-8 @xs:w-12"
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </PopupBody>
        <PopupFooter className="short:flex short:items-center short:justify-between short:gap-4 short:pt-2 pt-3">
          <div className="short:mb-0 mb-3 text-sm font-medium" aria-live="polite">
            <TotalLine
              label="Bids"
              total={totalBids}
              cardCount={cardCount}
              error={totalBids === cardCount && 'cannot equal card count!'}
            />
            <TotalLine
              label="Won"
              total={totalResults}
              cardCount={cardCount}
              error={totalResults !== cardCount && 'must equal card count!'}
            />
          </div>
          <button
            type="submit"
            disabled={!canSave}
            className="short:w-auto short:px-8 w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-blue-600"
          >
            Save Changes
          </button>
        </PopupFooter>
      </form>
    </Popup>
  );
}
