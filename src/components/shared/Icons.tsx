import type { ReactNode } from 'react';

import { isSuitRed, POWER_PLAY_PATH } from '../../lib/gameLogic.ts';
import type { GameMode, Suit } from '../../types/index.ts';

interface IconProps {
  className?: string;
}

const SUIT_ICON_FILES: Record<Suit, string> = {
  spades: 'suit-spades.svg',
  hearts: 'suit-hearts.svg',
  clubs: 'suit-clubs.svg',
  diamonds: 'suit-diamonds.svg',
};

const SUIT_LABELS: Record<Suit, string> = {
  spades: 'Spades',
  hearts: 'Hearts',
  clubs: 'Clubs',
  diamonds: 'Diamonds',
};

export function SuitIcon({ suit, className = 'h-5 w-5' }: { suit: Suit; className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}${SUIT_ICON_FILES[suit]}`}
      alt={SUIT_LABELS[suit]}
      className={`inline-block ${isSuitRed(suit) ? '' : 'dark:invert'} ${className}`}
    />
  );
}

export function CloseIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function PlusIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
    </svg>
  );
}

export function TrashIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}

const MODE_MARKS: Record<GameMode, { bg: string; title: string; glyph: ReactNode }> = {
  classic: {
    bg: 'bg-blue-600',
    title: 'Classic mode',
    glyph: (
      <path
        fill="currentColor"
        stroke="none"
        d="M12 3C9 7 4.5 10.2 4.5 14a4 4 0 0 0 6.4 3.2L9.6 21h4.8l-1.3-3.8A4 4 0 0 0 19.5 14C19.5 10.2 15 7 12 3z"
      />
    ),
  },
  advance: { bg: 'bg-green-500', title: 'Advance mode', glyph: <path strokeLinecap="round" d="M12 5v14m-7-7h14" /> },
  // ± glyph — Pro adds negative marking on top of Advance.
  pro: {
    bg: 'bg-purple-600',
    title: 'Pro mode',
    glyph: <path strokeLinecap="round" d="M12 3v10m-5-5h10M7 19h10" />,
  },
};

function ModeGlyph({ mode }: { mode: GameMode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={4} className="h-[65%] w-[65%]">
      {MODE_MARKS[mode].glyph}
    </svg>
  );
}

export function GameModeIcon({ mode, className = 'h-4 w-4' }: IconProps & { mode: GameMode }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full text-white ${MODE_MARKS[mode].bg} ${className}`}
      data-testid={`${mode}-mode-icon`}
    >
      <ModeGlyph mode={mode} />
    </span>
  );
}

export function AppIcon({
  className = 'h-8 w-8',
  mode = 'classic',
  badgeClassName = 'h-3.5 w-3.5',
}: IconProps & { mode?: GameMode; badgeClassName?: string }) {
  return (
    <span className={`relative inline-block ${className}`}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="Management Score Pad" className="h-full w-full" />
      {mode !== 'classic' && (
        <span
          // The card artwork is inset within the SVG viewBox — offsets anchor the badge to its visible corner.
          className={`absolute top-[10%] right-[17%] flex translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white ring-2 ring-white ${MODE_MARKS[mode].bg} ${badgeClassName}`}
          data-testid={`${mode}-mode-badge`}
          title={MODE_MARKS[mode].title}
        >
          <ModeGlyph mode={mode} />
        </span>
      )}
    </span>
  );
}

export function KeyboardIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" ry="2" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 8h.001M10 8h.001M14 8h.001M18 8h.001M8 12h.001M12 12h.001M16 12h.001M8 16h8"
      />
    </svg>
  );
}

export function BookIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
      />
    </svg>
  );
}

export function HistoryIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 2m6-2a9 9 0 11-2.636-6.364M21 3v4.5h-4.5" />
    </svg>
  );
}

export function ShareIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
      />
    </svg>
  );
}

export function DownloadIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
      />
    </svg>
  );
}

export function UndoIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
    </svg>
  );
}

export function CheckIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

export function CrossIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function GripIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="9" cy="5" r="1.5" />
      <circle cx="15" cy="5" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="19" r="1.5" />
      <circle cx="15" cy="19" r="1.5" />
    </svg>
  );
}

export function PencilIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zM19.5 7.125L16.862 4.487"
      />
    </svg>
  );
}

export function MenuIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function BoltIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={POWER_PLAY_PATH} />
    </svg>
  );
}
