import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { vibrateOnTap } from '../../lib/haptics.ts';
import type { GameRound, Player, Suit } from '../../types/index.ts';
import { PencilIcon } from '../shared/Icons.tsx';
import PlayerAvatar from '../shared/PlayerAvatar.tsx';
import { Popup, PopupBody, PopupFooter, PopupHeader } from '../shared/Popup.tsx';
import { Tooltip } from '../shared/Tooltip.tsx';
import PlayCard from './PlayCard.tsx';

interface Base {
  players: Player[];
  onClose: () => void;
}

interface BidMode extends Base {
  mode: 'bid';
  cardCount: number;
  trump: Suit;
  gameNumber: number;
  dealerId: string;
  onSubmit: (data: { bids: { playerId: string; bid: number }[]; dealerId: string }) => void;
}

interface ResultMode extends Base {
  mode: 'result';
  round: GameRound;
  onSubmit: (results: { playerId: string; result: number }[]) => void;
}

interface DetailsMode extends Base {
  mode: 'details';
  round: GameRound;
  onEditBids?: (bids: { playerId: string; bid: number }[]) => void;
}

type PlayFormPopupProps = BidMode | ResultMode | DetailsMode;

function createPlaySchema(players: Player[], cardCount: number, mode: 'bid' | 'result') {
  const prefix = mode === 'bid' ? 'bid' : 'result';
  const playerFields: Record<string, z.ZodType<number>> = {};
  for (const p of players) {
    playerFields[`${prefix}_${p.id}`] = z.coerce.number().int().min(0).max(cardCount);
  }

  return z.object(playerFields).refine(
    (data) => {
      let total = 0;
      for (const p of players) {
        const val = data[`${prefix}_${p.id}` as keyof typeof data];
        total += typeof val === 'number' ? val : 0;
      }
      return mode === 'bid' ? total !== cardCount : total === cardCount;
    },
    {
      message: mode === 'bid' ? `Total bids cannot equal ${cardCount}` : `Total results must equal ${cardCount}`,
      path: [`${prefix}_${players[0].id}`],
    },
  );
}

export default function PlayFormPopup(props: PlayFormPopupProps) {
  const { players, onClose, mode } = props;
  const [isEditingBids, setIsEditingBids] = useState(false);

  const cardCount = mode === 'bid' ? props.cardCount : props.round.cardCount;
  const trump = mode === 'bid' ? props.trump : props.round.trump;
  const gameNumber = mode === 'bid' ? props.gameNumber : props.round.gameNumber;

  const activeMode = isEditingBids ? 'bid' : mode;
  const schema = activeMode !== 'details' ? createPlaySchema(players, cardCount, activeMode) : undefined;

  const prefix = activeMode === 'bid' ? 'bid' : 'result';
  const defaultValues: Record<string, number> = {};
  for (const p of players) {
    defaultValues[`${prefix}_${p.id}`] = 0;
  }

  const form = useForm<Record<string, number>>({
    // biome-ignore lint/suspicious/noExplicitAny: dynamic zod schema produces incompatible inferred types
    resolver: schema ? (zodResolver(schema) as any) : undefined,
    defaultValues,
  });

  useEffect(() => {
    if (isEditingBids && mode === 'details') {
      const editDefaults: Record<string, number> = {};
      for (const pd of props.round.playerData) {
        editDefaults[`bid_${pd.playerId}`] = pd.bid;
      }
      form.reset(editDefaults);
    }
  }, [isEditingBids, mode, props, form]);

  const watchedValues = form.watch();
  const total = players.reduce((sum, p) => sum + (Number(watchedValues[`${prefix}_${p.id}`]) || 0), 0);

  // Tap-to-increment: faster than typing on mobile, and keeps the value clamped to [0, cardCount].
  const adjust = (name: string, delta: number) => {
    const current = Number(form.getValues(name)) || 0;
    const next = Math.min(cardCount, Math.max(0, current + delta));
    form.setValue(name, next, { shouldValidate: true, shouldDirty: true });
    if (next !== current) vibrateOnTap();
  };

  const dealerId = mode === 'bid' ? props.dealerId : props.round.playerData.find((d) => d.isDealer)?.playerId;
  const dealerIndex = players.findIndex((p) => p.id === dealerId);
  const ordered = [...players.slice(dealerIndex + 1), ...players.slice(0, dealerIndex + 1)];
  const dealerName = players.find((p) => p.id === dealerId)?.name ?? '';

  const onFormSubmit =
    mode === 'bid'
      ? form.handleSubmit((data: Record<string, number>) => {
          const bids = players.map((p) => ({
            playerId: p.id,
            bid: Number(data[`bid_${p.id}`]),
          }));
          props.onSubmit({ bids, dealerId: props.dealerId });
        })
      : mode === 'result'
        ? form.handleSubmit((data: Record<string, number>) => {
            const results = players.map((p) => ({
              playerId: p.id,
              result: Number(data[`result_${p.id}`]),
            }));
            props.onSubmit(results);
          })
        : isEditingBids && mode === 'details' && props.onEditBids
          ? form.handleSubmit((data: Record<string, number>) => {
              const bids = players.map((p) => ({
                playerId: p.id,
                bid: Number(data[`bid_${p.id}`]),
              }));
              props.onEditBids!(bids);
            })
          : undefined;

  const rootError = (form.formState.errors as Record<string, { message?: string }>)[`${prefix}_${players[0].id}`];

  const action =
    mode === 'bid' ? 'Place Bids' : mode === 'result' ? 'Enter Results' : isEditingBids ? 'Edit Bids' : 'Details';

  const sectionLabel = activeMode === 'bid' ? 'Bids' : mode === 'result' ? 'Results (hands won)' : 'Bids';

  // Animate the trump card during live play (bid/result) and when viewing the still-active round's details.
  const isActivePlay =
    mode === 'bid' || mode === 'result' || (mode === 'details' && props.round.phase === 'in_progress');

  const Wrapper = mode !== 'details' || isEditingBids ? 'form' : 'div';

  return (
    <Popup
      labelledBy="play-form-title"
      className="short:max-w-[min(40rem,calc(100vw-40px))] max-w-[min(32rem,calc(100vw-40px))]"
    >
      <PopupHeader onClose={onClose} closeTooltip="Close (Esc)">
        <div className="flex items-center gap-2.5">
          <PlayCard cardCount={cardCount} trump={trump} size="xs" />
          <h2 id="play-form-title" className="leading-tight">
            <span className="block text-lg font-bold text-gray-900">{action}</span>
            <span className="block text-xs font-normal text-gray-500">
              Play {gameNumber} &middot; {cardCount} {cardCount === 1 ? 'card' : 'cards'}
            </span>
          </h2>
        </div>
      </PopupHeader>

      <Wrapper onSubmit={onFormSubmit} className="flex min-h-0 flex-col">
        <PopupBody className="short:py-1 @container">
          {(mode === 'bid' || isEditingBids) && (
            <div className="short:hidden mb-3 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <img src={`${import.meta.env.BASE_URL}dealer.png`} alt="Dealer" className="h-8 w-8" />
              <div className="flex flex-col">
                <span className="text-[10px] font-semibold tracking-wider text-amber-600 uppercase dark:text-amber-300">
                  Dealer
                </span>
                <span className="text-sm font-bold text-gray-900">{dealerName}</span>
              </div>
            </div>
          )}

          <div className="flex gap-6">
            <div className="short:space-y-1 min-w-0 flex-1 space-y-3">
              <div className="short:space-y-1 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold tracking-wider text-gray-700 uppercase">{sectionLabel}</span>
                  {mode === 'details' && !isEditingBids && props.onEditBids && (
                    <Tooltip text="Edit bids">
                      <button
                        type="button"
                        aria-label="Edit bids"
                        onClick={() => setIsEditingBids(true)}
                        className="inline-flex items-center justify-center text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        <PencilIcon />
                      </button>
                    </Tooltip>
                  )}
                </div>
                <div className="short:@xl:grid-cols-2 short:@xl:gap-x-6 short:gap-1 grid grid-cols-1 gap-2">
                  {ordered.map((p) => {
                    const pd = mode !== 'bid' ? props.round.playerData.find((d) => d.playerId === p.id) : undefined;
                    const isDealer = mode === 'bid' ? p.id === dealerId : pd?.isDealer;

                    const needsRegistration = activeMode !== 'details';
                    const registration = needsRegistration ? form.register(`${prefix}_${p.id}`) : undefined;
                    const { ref: registerRef, ...rest } = registration ?? { ref: undefined };

                    return (
                      <div key={p.id} className="flex items-center gap-2">
                        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-gray-700">
                          <PlayerAvatar avatar={p.avatar} name={p.name} size="xs" />
                          <span className="truncate">{p.name}</span>
                          {isDealer && (
                            <img
                              src={`${import.meta.env.BASE_URL}dealer.png`}
                              alt="Dealer"
                              className="h-4 w-4 shrink-0"
                            />
                          )}
                        </span>

                        {(mode === 'bid' || isEditingBids) && (
                          <div className="flex shrink-0 items-stretch">
                            <button
                              type="button"
                              aria-label={`Decrease bid for ${p.name}`}
                              onClick={() => adjust(`${prefix}_${p.id}`, -1)}
                              className="flex w-9 touch-manipulation items-center justify-center rounded-l border border-red-200 bg-red-50 text-lg font-bold text-red-600 hover:bg-red-100 active:bg-red-200 dark:text-red-400"
                            >
                              &minus;
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={cardCount}
                              readOnly
                              tabIndex={-1}
                              aria-label={`Bid for ${p.name}`}
                              ref={(el) => registerRef?.(el)}
                              {...rest}
                              className="w-12 cursor-default border-y border-gray-300 px-1 py-1 text-center text-sm font-bold text-gray-900 focus:outline-none pointer-coarse:text-base"
                            />
                            <button
                              type="button"
                              aria-label={`Increase bid for ${p.name}`}
                              onClick={() => adjust(`${prefix}_${p.id}`, 1)}
                              className="flex w-9 touch-manipulation items-center justify-center rounded-r border border-green-200 bg-green-50 text-lg font-bold text-green-600 hover:bg-green-100 active:bg-green-200 dark:border-green-800 dark:text-green-400"
                            >
                              +
                            </button>
                          </div>
                        )}

                        {mode !== 'bid' && !isEditingBids && (
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700 dark:border-blue-800 dark:text-blue-300"
                              title={`Bid: ${pd?.bid}`}
                            >
                              {pd?.bid}
                            </span>
                            {mode === 'details' ? (
                              <span className="w-16 rounded border border-gray-300 px-2 py-1 text-center text-sm text-gray-400">
                                &mdash;
                              </span>
                            ) : (
                              <div className="flex shrink-0 items-stretch">
                                <button
                                  type="button"
                                  aria-label={`Decrease result for ${p.name}`}
                                  onClick={() => adjust(`${prefix}_${p.id}`, -1)}
                                  className="flex w-9 touch-manipulation items-center justify-center rounded-l border border-red-200 bg-red-50 text-lg font-bold text-red-600 hover:bg-red-100 active:bg-red-200 dark:text-red-400"
                                >
                                  &minus;
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={cardCount}
                                  readOnly
                                  tabIndex={-1}
                                  aria-label={`Result for ${p.name}`}
                                  ref={(el) => registerRef?.(el)}
                                  {...rest}
                                  className="w-12 cursor-default border-y border-gray-300 px-1 py-1 text-center text-sm font-bold text-gray-900 focus:outline-none pointer-coarse:text-base"
                                />
                                <button
                                  type="button"
                                  aria-label={`Increase result for ${p.name}`}
                                  onClick={() => adjust(`${prefix}_${p.id}`, 1)}
                                  className="flex w-9 touch-manipulation items-center justify-center rounded-r border border-green-200 bg-green-50 text-lg font-bold text-green-600 hover:bg-green-100 active:bg-green-200 dark:border-green-800 dark:text-green-400"
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {(mode === 'bid' || isEditingBids) && (
                <>
                  <div
                    className={`text-sm font-medium ${total === cardCount ? 'text-red-600 dark:text-red-400' : 'text-gray-600'}`}
                  >
                    Total: {total} / {cardCount} {total === cardCount && '(cannot equal card count!)'}
                  </div>
                  {rootError && (
                    <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                      {rootError.message}
                    </p>
                  )}
                </>
              )}

              {mode === 'result' && (
                <>
                  <div
                    className={`text-sm font-medium ${total === cardCount ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                  >
                    Total: {total} / {cardCount} {total !== cardCount && '(must equal card count!)'}
                  </div>
                  {rootError && (
                    <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                      {rootError.message}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="short:hidden hidden shrink-0 flex-col items-center justify-center @sm:mr-2 @sm:flex @md:mr-4">
              {/* Trump grows to fill available width, capped at the xl card on wide popups. */}
              <div className="@md:hidden">
                <PlayCard cardCount={cardCount} trump={trump} highlight={isActivePlay} />
              </div>
              <div className="hidden @md:block">
                <PlayCard cardCount={cardCount} trump={trump} size="xl" highlight={isActivePlay} />
              </div>
            </div>
          </div>
        </PopupBody>
        {mode === 'bid' && (
          <PopupFooter>
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700"
            >
              Play!
            </button>
          </PopupFooter>
        )}

        {mode === 'result' && (
          <PopupFooter>
            <button
              type="submit"
              className="w-full rounded-lg bg-green-600 py-2 font-medium text-white hover:bg-green-700"
            >
              Submit Results
            </button>
          </PopupFooter>
        )}

        {isEditingBids && (
          <PopupFooter>
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700"
            >
              Update Bids
            </button>
          </PopupFooter>
        )}
      </Wrapper>
    </Popup>
  );
}
