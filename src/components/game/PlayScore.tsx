import { useEffect, useRef, useState } from 'react';

import type { DoubleReason } from '../../lib/scoreCalculation.ts';
import { explainScore } from '../../lib/scoreExplanation.ts';
import type { GameMode, PlayerRoundData, RoundPhase } from '../../types/index.ts';
import AnimatedNumber from '../shared/AnimatedNumber.tsx';
import { CheckIcon, CrossIcon } from '../shared/Icons.tsx';
import { Tooltip } from '../shared/Tooltip.tsx';
import ScoreBreakdown from './ScoreBreakdown.tsx';
import { StreakBonusTag } from './ScoreTags.tsx';

const CONFETTI_COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899'];

function MiniConfetti() {
  const particles = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * 360;
    const rad = (angle * Math.PI) / 180;
    const distance = 15 + Math.random() * 10;
    const x = Math.cos(rad) * distance;
    const y = Math.sin(rad) * distance;
    const rotation = Math.random() * 720 - 360;
    const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    const shape = Math.random() > 0.5 ? '50%' : '2px';
    return { x, y, rotation, color, shape, delay: Math.random() * 0.15 };
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-visible" aria-hidden="true">
      {particles.map((p, i) => (
        <div
          key={i}
          className="mini-confetti-piece"
          style={
            {
              left: '50%',
              top: '50%',
              backgroundColor: p.color,
              borderRadius: p.shape,
              '--x': `${p.x}px`,
              '--y': `${p.y}px`,
              '--r': `${p.rotation}deg`,
              animationDelay: `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

interface PlayScoreProps {
  playerData: PlayerRoundData;
  phase: RoundPhase;
  gameMode: GameMode;
  doubleReason: DoubleReason | null;
  isLeader?: boolean;
}

export default function PlayScore({ playerData, phase, gameMode, doubleReason, isLeader = false }: PlayScoreProps) {
  const { bid, result, score, bonus, isDealer } = playerData;
  const prevPhaseRef = useRef(phase);

  const [showConfetti, setShowConfetti] = useState(false);
  const [showCellHighlight, setShowCellHighlight] = useState(false);
  const [animateScore, setAnimateScore] = useState(false);

  useEffect(() => {
    const justCompleted = prevPhaseRef.current !== 'completed' && phase === 'completed';
    prevPhaseRef.current = phase;

    if (justCompleted) {
      setShowCellHighlight(true);
      setAnimateScore(true);
      if (score != null && score > 0) {
        setShowConfetti(true);
      }
      const timer = setTimeout(() => {
        setShowConfetti(false);
        setShowCellHighlight(false);
        setAnimateScore(false);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [phase, score]);

  // Non-leader cells are softened so the active row (amber ring) and the
  // leader's column (a touch more saturated) read at a glance.
  const made = score != null && score > 0;
  let bgColor = isLeader ? 'bg-amber-100/70' : 'bg-amber-50/60';
  if (phase === 'completed') {
    if (made) {
      bgColor = isLeader ? 'bg-green-100/70' : 'bg-green-50/50';
    } else {
      bgColor = isLeader ? 'bg-red-100/60' : 'bg-red-50/50';
    }
  }

  const resultDisplay = phase === 'completed' ? result : '-';
  const steps = explainScore(playerData, gameMode, doubleReason);

  const scoreAndBid = (
    <div className="flex h-full w-full flex-col items-center justify-center">
      <div
        className={`inline-flex items-center text-lg leading-tight font-bold ${phase === 'completed' ? (made ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400') : 'text-gray-900'}`}
      >
        {/* Shape cue so made/missed does not rely on color alone (WCAG 1.4.1). */}
        {phase === 'completed' &&
          (made ? (
            <CheckIcon className="mr-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <CrossIcon className="mr-0.5 h-3.5 w-3.5 shrink-0" />
          ))}
        {phase === 'completed' ? animateScore ? <AnimatedNumber value={score ?? 0} /> : score : '-'}
        {isDealer && (
          <img
            src={`${import.meta.env.BASE_URL}dealer.png`}
            alt="Dealer"
            className="absolute top-0.5 right-0.5 h-3 w-3 sm:static sm:ml-0.5 sm:self-start"
          />
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-0.5 text-xs leading-tight sm:gap-1">
        <span className="rounded-full bg-blue-100 px-1 py-0.5 font-medium text-blue-700 sm:px-1.5 dark:text-blue-300">
          {bid}
        </span>
        <span className="text-gray-300">/</span>
        <span className="rounded-full bg-emerald-100 px-1 py-0.5 font-medium text-emerald-700 sm:px-1.5 dark:text-emerald-300">
          {resultDisplay}
        </span>
      </div>
    </div>
  );

  return (
    <td
      className={`relative h-16 border border-gray-200 px-0.5 py-1 sm:px-2 ${bgColor} ${showCellHighlight ? 'animate-cell-highlight' : ''}`}
    >
      {showConfetti && <MiniConfetti />}
      {bonus && <StreakBonusTag bonus={bonus} className="absolute top-0 left-0 rounded-br-md leading-3" />}
      {steps ? (
        <Tooltip
          block
          showOnTap
          className="h-full cursor-help"
          text={<ScoreBreakdown playerData={playerData} steps={steps} />}
        >
          {scoreAndBid}
        </Tooltip>
      ) : (
        scoreAndBid
      )}
    </td>
  );
}
