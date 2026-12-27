import type { ComponentProps } from 'react';

interface StepperProps extends ComponentProps<'input'> {
  label: 'bid' | 'result';
  playerName: string;
  onAdjust: (delta: number) => void;
}

/** Tap to change a number: faster than typing on a phone, and the caller can keep the value in range. */
export default function Stepper({ label, playerName, onAdjust, className = 'w-12', ...input }: StepperProps) {
  return (
    <div className="flex shrink-0 items-stretch">
      <button
        type="button"
        aria-label={`Decrease ${label} for ${playerName}`}
        onClick={() => onAdjust(-1)}
        className="flex w-9 touch-manipulation items-center justify-center rounded-l border border-red-200 bg-red-50 text-lg font-bold text-red-600 hover:bg-red-100 active:bg-red-200 dark:text-red-400"
      >
        &minus;
      </button>
      <input
        type="number"
        min={0}
        readOnly
        tabIndex={-1}
        aria-label={`${label === 'bid' ? 'Bid' : 'Result'} for ${playerName}`}
        {...input}
        className={`bg-surface cursor-default border-y border-gray-300 px-1 py-1 text-center text-sm font-bold text-gray-900 focus:outline-none pointer-coarse:text-base ${className}`}
      />
      <button
        type="button"
        aria-label={`Increase ${label} for ${playerName}`}
        onClick={() => onAdjust(1)}
        className="flex w-9 touch-manipulation items-center justify-center rounded-r border border-green-200 bg-green-50 text-lg font-bold text-green-600 hover:bg-green-100 active:bg-green-200 dark:border-green-800 dark:text-green-400"
      >
        +
      </button>
    </div>
  );
}
