import { isSuitRed } from '../../lib/gameLogic.ts';
import type { Suit } from '../../types/index.ts';
import { SuitIcon } from '../shared/Icons.tsx';
import { PowerPlayBadge } from './ScoreTags.tsx';

interface PlayCardProps {
  cardCount: number;
  trump: Suit;
  size?: 'xs' | 'sm' | 'lg' | 'xl';
  highlight?: boolean;
  isPowerPlay?: boolean;
}

export default function PlayCard({ cardCount, trump, size = 'lg', highlight, isPowerPlay }: PlayCardProps) {
  const isRed = isSuitRed(trump);
  const textColor = isRed ? 'text-red-600' : 'text-gray-900';

  if (size === 'xs') {
    return (
      <div className="light-only bg-surface relative flex h-10 w-7 flex-col items-center justify-center rounded border border-gray-300 shadow-sm">
        <span className={`absolute top-0.5 left-0.5 text-[7px] leading-none font-bold ${textColor}`}>{cardCount}</span>
        <span className={highlight ? 'animate-flip-y' : ''}>
          <SuitIcon suit={trump} className="h-2.5 w-2.5" />
        </span>
        <span className={`absolute right-0.5 bottom-0.5 rotate-180 text-[7px] leading-none font-bold ${textColor}`}>
          {cardCount}
        </span>
        {isPowerPlay && <PowerPlayBadge className="absolute -bottom-1 -left-1 h-4 w-4" />}
      </div>
    );
  }

  if (size === 'sm') {
    return (
      <div className="light-only bg-surface relative flex h-14 w-10 flex-col items-center justify-center rounded border border-gray-300 shadow-sm">
        <span className={`absolute top-0 left-0.5 text-[10px] font-bold ${textColor}`}>{cardCount}</span>
        <span className={highlight ? 'animate-flip-y' : ''}>
          <SuitIcon suit={trump} className="h-4 w-4" />
        </span>
        <span className={`absolute right-0.5 bottom-0 rotate-180 text-[10px] font-bold ${textColor}`}>{cardCount}</span>
        {isPowerPlay && <PowerPlayBadge className="absolute -bottom-0.5 -left-0.5 h-5 w-5" />}
      </div>
    );
  }

  // Mirrors the active-round treatment in the scoreboard: amber ring + flipping suit.
  const activeRing = highlight ? 'border-amber-400 ring-2 ring-amber-300' : 'border-gray-300';

  if (size === 'xl') {
    return (
      <div
        className={`light-only bg-surface relative flex h-48 w-32 flex-col items-center justify-center rounded-xl border-2 shadow-md ${activeRing}`}
      >
        <span className={`absolute top-2 left-2.5 text-base font-bold ${textColor}`}>{cardCount}</span>
        <span className={highlight ? 'animate-flip-y' : ''}>
          <SuitIcon suit={trump} className="h-16 w-16" />
        </span>
        <span className={`absolute right-2.5 bottom-2 rotate-180 text-base font-bold ${textColor}`}>{cardCount}</span>
        {isPowerPlay && <PowerPlayBadge className="absolute -bottom-2.5 -left-2.5 h-10 w-10" />}
      </div>
    );
  }

  return (
    <div
      className={`light-only bg-surface relative flex h-36 w-24 flex-col items-center justify-center rounded-lg border-2 shadow-md ${activeRing}`}
    >
      <span className={`absolute top-1.5 left-2 text-sm font-bold ${textColor}`}>{cardCount}</span>
      <span className={highlight ? 'animate-flip-y' : ''}>
        <SuitIcon suit={trump} className="h-10 w-10" />
      </span>
      <span className={`absolute right-2 bottom-1.5 rotate-180 text-sm font-bold ${textColor}`}>{cardCount}</span>
      {isPowerPlay && <PowerPlayBadge className="absolute -bottom-2 -left-2 h-8 w-8" />}
    </div>
  );
}
