import { useState } from 'react';

import { useAppContext } from '../../context/AppContext.tsx';
import { getSwitchBlocker } from '../../lib/scoreCalculation.ts';
import type { GameMode } from '../../types/index.ts';
import { PowerPlayBadge } from '../game/ScoreTags.tsx';
import { GAME_MODES } from './GameModeToggle.tsx';
import { AppIcon } from './Icons.tsx';
import { Popup, PopupBody, PopupFooter, PopupHeader } from './Popup.tsx';

interface GameModeSwitchPopupProps {
  onClose: () => void;
}

export function GameModeSwitchPopup({ onClose }: GameModeSwitchPopupProps) {
  const { state, dispatch } = useAppContext();
  const [selected, setSelected] = useState<GameMode>(state.gameMode);
  const hasCompletedRounds = state.rounds.some((r) => r.phase === 'completed');
  const modes = GAME_MODES.map((mode) => ({ ...mode, blocker: getSwitchBlocker(state.rounds, state, mode.value) }));
  const canSwitch = modes.some((mode) => mode.value !== state.gameMode && !mode.blocker);

  const confirmSwitch = () => {
    dispatch({ type: 'SET_GAME_MODE', mode: selected });
    onClose();
  };

  return (
    <Popup labelledBy="mode-switch-title" className="max-w-[min(24rem,calc(100vw-40px))] sm:max-w-lg">
      <PopupHeader onClose={onClose}>
        <h2 id="mode-switch-title" className="font-bold text-gray-900">
          Switch Game Mode
        </h2>
      </PopupHeader>
      <PopupBody>
        <div className="space-y-2">
          {modes.map((mode) => {
            const isSelected = selected === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                disabled={mode.blocker !== null}
                aria-pressed={isSelected}
                onClick={() => setSelected(mode.value)}
                className={`w-full rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 enabled:hover:border-gray-300 disabled:cursor-not-allowed disabled:bg-gray-100'
                }`}
              >
                <span className={`flex items-center gap-2 ${mode.blocker ? 'opacity-50' : ''}`}>
                  <AppIcon className="h-6 w-6" mode={mode.value} badgeClassName="h-3 w-3" />
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${mode.activeClass}`}>
                    {mode.label}
                  </span>
                  {mode.value === state.gameMode && (
                    <span className="ml-auto rounded-full bg-gray-700 px-2 py-0.5 text-[10px] font-medium text-gray-50">
                      Current
                    </span>
                  )}
                </span>
                {mode.blocker && (
                  <span className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <PowerPlayBadge className="h-4 w-4 shrink-0" />
                    Can’t switch: {mode.blocker}
                  </span>
                )}
                <span
                  className={`mt-1.5 block space-y-0.5 pl-2 text-xs text-gray-500 ${mode.blocker ? 'opacity-50' : ''}`}
                >
                  {mode.rules.map((rule) => (
                    <span key={rule} className="flex items-baseline gap-1.5">
                      <span aria-hidden="true" className="text-gray-400">
                        &bull;
                      </span>
                      {rule}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        {hasCompletedRounds && canSwitch && (
          <p className="mt-3 text-sm text-gray-600">
            Switching re-scores all completed plays under the new rules &mdash; standings may change.
          </p>
        )}
      </PopupBody>
      <PopupFooter className="flex gap-3">
        <button
          type="button"
          disabled={selected === state.gameMode}
          className="flex-1 rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          onClick={confirmSwitch}
        >
          Switch Mode
        </button>
        <button
          type="button"
          className="flex-1 rounded bg-gray-200 px-4 py-2 font-medium text-gray-700 hover:bg-gray-300"
          onClick={onClose}
        >
          Cancel
        </button>
      </PopupFooter>
    </Popup>
  );
}
