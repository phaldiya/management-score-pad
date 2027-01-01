import type { DoubleReason } from '../../lib/scoreCalculation.ts';
import { BoltIcon } from '../shared/Icons.tsx';

export const DOUBLE_LABELS: Record<DoubleReason, string> = {
  'power-play': 'Power Play counts double',
  'last-play': 'Last play counts double',
};

export function StreakBonusTag({ bonus, className = '' }: { bonus: number; className?: string }) {
  return (
    <span
      title="Streak bonus: 3 or more exact bids in a row"
      className={`shrink-0 bg-amber-400 px-1 text-[10px] font-bold text-black ${className}`}
    >
      +{bonus}
      <span className="sr-only"> streak bonus</span>
    </span>
  );
}

export function DoublePointsTag({ reason, className = '' }: { reason: DoubleReason; className?: string }) {
  return (
    <span
      title={DOUBLE_LABELS[reason]}
      className={`inline-flex shrink-0 items-center rounded-full bg-amber-400 px-1 text-[10px] leading-3.5 font-bold text-black ${className}`}
    >
      {reason === 'power-play' && <BoltIcon className="mr-0.5 h-2.5 w-2.5" />}
      <span aria-hidden="true">&times;2</span>
      <span className="sr-only">{DOUBLE_LABELS[reason]}</span>
    </span>
  );
}

export function PowerPlayBadge({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <span
      title="Power Play"
      className={`inline-flex items-center justify-center rounded-full bg-amber-400 text-black shadow-sm ${className}`}
    >
      <BoltIcon className="h-3/5 w-3/5" />
    </span>
  );
}
