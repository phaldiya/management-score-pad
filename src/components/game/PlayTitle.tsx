import type { DoubleReason } from '../../lib/scoreCalculation.ts';
import type { Suit } from '../../types/index.ts';
import PlayCard from './PlayCard.tsx';
import { DOUBLE_LABELS, DoublePointsTag } from './ScoreTags.tsx';

interface PlayTitleProps {
  id: string;
  title: string;
  gameNumber: number;
  cardCount: number;
  trump: Suit;
  doubleReason: DoubleReason | null;
}

export default function PlayTitle({ id, title, gameNumber, cardCount, trump, doubleReason }: PlayTitleProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <PlayCard cardCount={cardCount} trump={trump} size="xs" isPowerPlay={doubleReason === 'power-play'} />
      <h2 id={id} className="min-w-0">
        <span className="flex items-center gap-2 text-lg leading-5 font-bold text-gray-900 sm:leading-6">
          {title}
          {doubleReason && (
            <span aria-hidden="true" className="flex">
              <DoublePointsTag reason={doubleReason} />
            </span>
          )}
        </span>
        {/* The label wraps on phones. These line heights keep all three lines within the height of the close button. */}
        <span className="flex flex-wrap gap-x-2 text-xs leading-3 font-normal text-gray-500 sm:leading-4">
          <span>
            Play {gameNumber} &middot; {cardCount} {cardCount === 1 ? 'card' : 'cards'}
          </span>
          {doubleReason && (
            <span className="text-[11px] font-semibold text-amber-700 max-[359px]:text-[10px] dark:text-amber-300">
              {DOUBLE_LABELS[doubleReason]}
            </span>
          )}
        </span>
      </h2>
    </div>
  );
}
