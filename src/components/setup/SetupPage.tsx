import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { useAppContext } from '../../context/AppContext.tsx';
import { getRandomAvatar } from '../../lib/avatars.ts';
import { MAX_PLAYER_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from '../../lib/gameLogic.ts';
import { clearActiveGame, getStoredAvatar, loadActiveGame, rememberAvatars } from '../../lib/storage.ts';
import { useDragReorder } from '../../lib/useDragReorder.ts';
import type { AppState } from '../../types/index.ts';
import AvatarPicker from '../shared/AvatarPicker.tsx';
import { GameModeToggle } from '../shared/GameModeToggle.tsx';
import { AppIcon, GripIcon, PlusIcon, TrashIcon } from '../shared/Icons.tsx';
import PlayerAvatar from '../shared/PlayerAvatar.tsx';
import { Tooltip } from '../shared/Tooltip.tsx';
import RestoreGamePopup from './RestoreGamePopup.tsx';

interface DraftPlayer {
  name: string;
  avatar: string;
  // True once the user manually picks an avatar, which suppresses name-based recall.
  manual: boolean;
}

function createInitialPlayers(count: number): DraftPlayer[] {
  const players: DraftPlayer[] = [];
  for (let i = 0; i < count; i++) {
    players.push({ name: '', avatar: getRandomAvatar(players.map((p) => p.avatar)), manual: false });
  }
  return players;
}

export default function SetupPage() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();
  const [players, setPlayers] = useState<DraftPlayer[]>(() => createInitialPlayers(MIN_PLAYERS));
  const [savedGame, setSavedGame] = useState<AppState | null>(null);
  const [pickerOpen, setPickerOpen] = useState<number | null>(null);
  const { dragIndex, overIndex, getDragProps, getHandleProps } = useDragReorder(players, setPlayers);

  useEffect(() => {
    const saved = loadActiveGame();
    if (saved && saved.gamePhase === 'playing') {
      const allCompleted =
        saved.rounds.length === saved.totalGames && saved.rounds.every((r) => r.phase === 'completed');
      if (!allCompleted) {
        setSavedGame(saved);
      }
    }
  }, []);

  const handleRestore = () => {
    if (savedGame) {
      dispatch({ type: 'LOAD_STATE', state: savedGame });
      navigate('/game');
    }
  };

  const handleStartNew = () => {
    clearActiveGame();
    setSavedGame(null);
  };

  const updateName = (index: number, value: string) => {
    const updated = [...players];
    // Recall a previously stored avatar for this name unless the user picked one manually.
    const recalled = updated[index].manual ? null : getStoredAvatar(value);
    updated[index] = { ...updated[index], name: value, avatar: recalled ?? updated[index].avatar };
    setPlayers(updated);
  };

  const updateAvatar = (index: number, avatar: string) => {
    const updated = [...players];
    updated[index] = { ...updated[index], avatar, manual: true };
    setPlayers(updated);
  };

  const addPlayer = () => {
    setPlayers([...players, { name: '', avatar: getRandomAvatar(players.map((p) => p.avatar)), manual: false }]);
  };

  const removePlayer = (index: number) => {
    setPlayers(players.filter((_, i) => i !== index));
  };

  const trimmedNames = players.map((p) => p.name.trim());
  const filledPlayers = players.filter((p) => p.name.trim().length > 0);
  const allFilled = trimmedNames.every((n) => n.length > 0);

  // Duplicate detection (case-insensitive)
  const duplicateIndices = new Set<number>();
  for (let i = 0; i < trimmedNames.length; i++) {
    if (trimmedNames[i].length === 0) continue;
    for (let j = i + 1; j < trimmedNames.length; j++) {
      if (trimmedNames[j].length === 0) continue;
      if (trimmedNames[i].toLowerCase() === trimmedNames[j].toLowerCase()) {
        duplicateIndices.add(i);
        duplicateIndices.add(j);
      }
    }
  }

  const tooShortIndices = new Set<number>();
  for (let i = 0; i < trimmedNames.length; i++) {
    if (trimmedNames[i].length > 0 && trimmedNames[i].length < 2) {
      tooShortIndices.add(i);
    }
  }

  const hasDuplicates = duplicateIndices.size > 0;
  const hasTooShort = tooShortIndices.size > 0;
  const canStart = filledPlayers.length >= MIN_PLAYERS && !hasDuplicates && !hasTooShort;

  const handleStart = () => {
    const gamePlayers = filledPlayers.map((p) => ({
      id: crypto.randomUUID(),
      name: p.name.trim(),
      avatar: p.avatar,
    }));
    rememberAvatars(gamePlayers);
    dispatch({ type: 'SET_PLAYERS', players: gamePlayers });
    dispatch({ type: 'START_GAME' });
    navigate('/game');
  };

  return (
    <div className="flex flex-[1_0_auto] items-center justify-center bg-gray-50 p-4">
      {savedGame && <RestoreGamePopup savedState={savedGame} onRestore={handleRestore} onStartNew={handleStartNew} />}

      <div className="flex w-full max-w-3xl items-center gap-8">
        <div className="hidden shrink-0 flex-col items-center justify-center gap-4 self-stretch md:flex">
          <AppIcon className="short:h-40 short:w-40 h-80 w-80" mode={state.gameMode} badgeClassName="h-6 w-6" />
          <GameModeToggle showHint />
        </div>

        <div className="w-full max-w-md">
          <div className="mb-6 md:hidden">
            <div className="flex flex-col items-center gap-2 text-center">
              <AppIcon
                className="h-20 w-20 [@media(min-height:700px)]:h-40 [@media(min-height:700px)]:w-40"
                mode={state.gameMode}
                badgeClassName="h-5 w-5 [@media(min-height:700px)]:h-6 [@media(min-height:700px)]:w-6"
              />
              <GameModeToggle showHint />
              <h2 className="text-2xl font-bold text-gray-900">Management (Judgement)</h2>
            </div>
          </div>

          <h2 className="mb-1 hidden text-center text-3xl font-bold text-gray-900 md:block">Management (Judgement)</h2>
          <p className="mb-4 text-center text-sm text-gray-700">Enter player names to start a new game</p>

          <div className="space-y-3">
            {players.map((player, index) => (
              <div
                key={index}
                {...getDragProps(index)}
                className={`rounded-lg transition-all ${dragIndex === index ? 'opacity-40' : ''} ${overIndex === index && dragIndex !== index ? 'border-t-2 border-blue-500' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex shrink-0 cursor-grab touch-none items-center justify-center text-gray-400 hover:text-gray-600 active:cursor-grabbing pointer-coarse:-ml-3"
                    aria-label={`Drag to reorder ${player.name || `Player ${index + 1}`}`}
                    {...getHandleProps(index)}
                  >
                    <GripIcon className="h-5 w-5" />
                  </button>
                  <Tooltip text="Change avatar">
                    <button
                      type="button"
                      onClick={() => setPickerOpen(pickerOpen === index ? null : index)}
                      className="rounded-full border-2 border-transparent hover:border-blue-400"
                      aria-label={`Change avatar for ${player.name || `Player ${index + 1}`}`}
                    >
                      <PlayerAvatar avatar={player.avatar} name={player.name || `Player ${index + 1}`} size="md" />
                    </button>
                  </Tooltip>
                  {pickerOpen === index && (
                    <AvatarPicker
                      selected={player.avatar}
                      onSelect={(avatar) => updateAvatar(index, avatar)}
                      onClose={() => setPickerOpen(null)}
                      playerName={player.name.trim() || `Player ${index + 1}`}
                    />
                  )}
                  <input
                    type="text"
                    maxLength={MAX_PLAYER_NAME_LENGTH}
                    // biome-ignore lint/a11y/noAutofocus: focusing the first name field is the expected entry point
                    autoFocus={index === 0}
                    placeholder={`Player ${index + 1}`}
                    aria-label={`Player ${index + 1} name`}
                    aria-invalid={duplicateIndices.has(index) || tooShortIndices.has(index) || undefined}
                    aria-describedby={
                      duplicateIndices.has(index) || tooShortIndices.has(index) ? `player-error-${index}` : undefined
                    }
                    value={player.name}
                    onChange={(e) => updateName(index, e.target.value)}
                    className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-gray-900 placeholder:text-gray-500 focus:ring-1 focus:outline-none pointer-coarse:min-h-11 ${
                      duplicateIndices.has(index) || tooShortIndices.has(index)
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                    }`}
                  />
                  {index >= MIN_PLAYERS && (
                    <Tooltip text="Remove player">
                      <button
                        type="button"
                        onClick={() => removePlayer(index)}
                        className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-300 p-2 text-gray-600 hover:border-red-300 hover:text-red-500 dark:hover:text-red-400"
                        aria-label={`Remove player ${index + 1}`}
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </Tooltip>
                  )}
                </div>
                {/* Aligns the error with the input: grip (20px, or 32px on touch) + avatar button (44px) + two gap-2 (16px) */}
                {duplicateIndices.has(index) && (
                  <p
                    id={`player-error-${index}`}
                    className="mt-1 ml-20 text-xs text-red-600 dark:text-red-400 pointer-coarse:ml-23"
                    role="alert"
                  >
                    Duplicate player name
                  </p>
                )}
                {!duplicateIndices.has(index) && tooShortIndices.has(index) && (
                  <p
                    id={`player-error-${index}`}
                    className="mt-1 ml-20 text-xs text-red-600 dark:text-red-400 pointer-coarse:ml-23"
                    role="alert"
                  >
                    Name must be at least 2 characters
                  </p>
                )}
              </div>
            ))}
          </div>

          {players.length < MAX_PLAYERS ? (
            <button
              type="button"
              onClick={addPlayer}
              disabled={!allFilled}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 py-2 text-sm text-gray-700 hover:border-blue-400 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-300 disabled:hover:text-gray-700 dark:hover:text-blue-400"
            >
              <PlusIcon className="h-4 w-4" />
              Add Player
            </button>
          ) : (
            <p className="mt-3 text-center text-sm text-gray-600">{MAX_PLAYERS} players is the maximum.</p>
          )}

          <button
            type="button"
            disabled={!canStart}
            onClick={handleStart}
            className="disabled:bg-surface mt-6 w-full rounded-lg bg-blue-600 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:border-2 disabled:border-dashed disabled:border-blue-300 disabled:text-blue-400"
          >
            {canStart ? `Start Game (${filledPlayers.length} players)` : 'Enter player names to start'}
          </button>
        </div>
      </div>
    </div>
  );
}
