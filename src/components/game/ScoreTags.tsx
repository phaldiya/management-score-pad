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

export function DoublePointsTag({ className = '' }: { className?: string }) {
  return (
    <span
      title="Last play counts double"
      className={`shrink-0 rounded-full bg-purple-600 px-1 text-[10px] leading-3.5 font-bold text-white ${className}`}
    >
      <span aria-hidden="true">&times;2</span>
      <span className="sr-only">Counts double</span>
    </span>
  );
}
