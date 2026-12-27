import { useCallback, useEffect } from 'react';

import type { AppState } from '../../types/index.ts';
import { Popup } from '../shared/Popup.tsx';

interface RestoreGamePopupProps {
  savedState: AppState;
  onRestore: () => void;
  onStartNew: () => void;
}

export default function RestoreGamePopup({ savedState, onRestore, onStartNew }: RestoreGamePopupProps) {
  const completedRounds = savedState.rounds.filter((r) => r.phase === 'completed').length;
  const playerNames = savedState.players.map((p) => p.name).join(', ');

  const restoreRef = useCallback((el: HTMLButtonElement | null) => el?.focus(), []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onStartNew();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onStartNew]);

  return (
    <Popup labelledBy="restore-game-title" className="max-w-[min(28rem,calc(100vw-40px))]">
      <div className="min-h-0 overflow-y-auto p-6">
        <h2 id="restore-game-title" className="mb-4 text-xl font-bold text-gray-900">
          Unfinished Game Found
        </h2>
        <div className="mb-6 space-y-2 text-sm text-gray-600">
          <p>
            <span className="font-medium text-gray-800">Players:</span> {playerNames}
          </p>
          <p>
            <span className="font-medium text-gray-800">Progress:</span> {completedRounds} / {savedState.totalGames}{' '}
            rounds completed
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            ref={restoreRef}
            className="flex-1 rounded bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700"
            onClick={onRestore}
          >
            Restore Game
          </button>
          <button
            type="button"
            className="flex-1 rounded bg-gray-200 px-4 py-2 font-medium text-gray-700 hover:bg-gray-300"
            onClick={onStartNew}
          >
            Start New Game
          </button>
        </div>
      </div>
    </Popup>
  );
}
