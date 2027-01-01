import type { ScoreStep } from '../../lib/scoreExplanation.ts';
import type { PlayerRoundData } from '../../types/index.ts';

interface ScoreBreakdownProps {
  playerData: PlayerRoundData;
  steps: ScoreStep[];
}

export default function ScoreBreakdown({ playerData, steps }: ScoreBreakdownProps) {
  const { bid, result, score } = playerData;
  return (
    <div className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 py-0.5">
      <p className="col-span-2 mb-1 text-sm font-bold">
        Bid {bid}, won {result}
      </p>
      {steps.map(({ label, value }) => (
        <div key={label} className="col-span-2 grid grid-cols-subgrid">
          <span>{label}</span>
          <span className="text-right tabular-nums">{value}</span>
        </div>
      ))}
      {steps.length > 1 && (
        <div className="col-span-2 mt-0.5 grid grid-cols-subgrid border-t border-gray-500 pt-1 font-bold">
          <span>Score</span>
          <span className="text-right tabular-nums">{String(score).replace('-', '−')}</span>
        </div>
      )}
    </div>
  );
}
