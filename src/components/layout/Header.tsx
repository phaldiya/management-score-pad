import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { useAppContext } from '../../context/AppContext.tsx';
import { exportScoreboardPdf } from '../../lib/exportPdf.ts';
import { rememberAvatars } from '../../lib/storage.ts';
import GameHistoryPopup from '../game/GameHistoryPopup.tsx';
import { GameModeSwitchPopup } from '../shared/GameModeSwitchPopup.tsx';
import { GAME_MODES } from '../shared/GameModeToggle.tsx';
import { GameRulesPopup } from '../shared/GameRulesPopup.tsx';
import {
  AppIcon,
  BookIcon,
  ChevronDownIcon,
  DownloadIcon,
  HistoryIcon,
  KeyboardIcon,
  PlusIcon,
  ShareIcon,
} from '../shared/Icons.tsx';
import { KeyboardShortcutsPopup } from '../shared/KeyboardShortcutsPopup.tsx';
import { Popup, PopupBody, PopupFooter, PopupHeader } from '../shared/Popup.tsx';
import { Tooltip } from '../shared/Tooltip.tsx';
import { TransferGamePopup } from '../shared/TransferGamePopup.tsx';
import HeaderMenu, { type HeaderMenuItem } from './HeaderMenu.tsx';

export default function Header() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showModeSwitch, setShowModeSwitch] = useState(false);
  const [showPdfError, setShowPdfError] = useState(false);

  const isPlaying = state.gamePhase === 'playing';
  const canExportPdf = isPlaying && state.rounds.length > 0;
  const currentMode = GAME_MODES.find((mode) => mode.value === state.gameMode);

  const hasRoundsInProgress = state.rounds.length > 0 && state.rounds.some((r) => r.phase !== 'completed');
  const hasCompletedRounds = state.rounds.some((r) => r.phase === 'completed');
  const gameInProgress = hasRoundsInProgress || hasCompletedRounds;

  // Only one popup at a time — keyboard shortcuts work even while another popup is open.
  const closeAllPopups = useCallback(() => {
    setShowConfirm(false);
    setShowShortcuts(false);
    setShowRules(false);
    setShowTransfer(false);
    setShowHistory(false);
    setShowModeSwitch(false);
    setShowPdfError(false);
  }, []);

  const handleNewGame = useCallback(() => {
    closeAllPopups();
    if (gameInProgress) {
      setShowConfirm(true);
    } else {
      dispatch({ type: 'RESET_GAME' });
    }
  }, [closeAllPopups, gameInProgress, dispatch]);

  const openModeSwitch = useCallback(() => {
    closeAllPopups();
    setShowModeSwitch(true);
  }, [closeAllPopups]);

  const exportPdf = useCallback(async () => {
    try {
      await exportScoreboardPdf(state.players, state.rounds, currentMode?.label);
    } catch {
      closeAllPopups();
      setShowPdfError(true);
    }
  }, [state.players, state.rounds, currentMode, closeAllPopups]);

  const handleRematchFromHistory = useCallback(
    (players: { name: string; avatar: string }[]) => {
      const gamePlayers = players.map((p) => ({ id: crypto.randomUUID(), name: p.name, avatar: p.avatar }));
      rememberAvatars(gamePlayers);
      dispatch({ type: 'SET_PLAYERS', players: gamePlayers });
      dispatch({ type: 'START_GAME' });
      setShowHistory(false);
      navigate('/game');
    },
    [dispatch, navigate],
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showModeSwitch) {
          setShowModeSwitch(false);
          return;
        }
        if (showHistory) {
          setShowHistory(false);
          return;
        }
        if (showTransfer) {
          setShowTransfer(false);
          return;
        }
        if (showRules) {
          setShowRules(false);
          return;
        }
        if (showShortcuts) {
          setShowShortcuts(false);
          return;
        }
        if (showConfirm) {
          setShowConfirm(false);
          return;
        }
        if (showPdfError) setShowPdfError(false);
        return;
      }
      if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        e.preventDefault();
        closeAllPopups();
        setShowShortcuts(true);
        return;
      }
      // Cmd/Ctrl+P for Export PDF (only on game page with rounds)
      if (e.key === 'p' && (e.metaKey || e.ctrlKey) && canExportPdf) {
        e.preventDefault();
        if (!e.repeat) exportPdf();
        return;
      }
      // Shift+S for Share/Transfer (only on game page)
      if (e.key === 'S' && e.shiftKey && !e.metaKey && !e.ctrlKey && state.gamePhase === 'playing') {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        e.preventDefault();
        closeAllPopups();
        setShowTransfer(true);
        return;
      }
      // Shift+N for New Game (only on game page)
      if (e.key === 'N' && e.shiftKey && !e.metaKey && !e.ctrlKey && state.gamePhase === 'playing') {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        e.preventDefault();
        handleNewGame();
        return;
      }
      // Shift+M for mode switch (only on game page)
      if (e.key === 'M' && e.shiftKey && !e.metaKey && !e.ctrlKey && state.gamePhase === 'playing') {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        e.preventDefault();
        openModeSwitch();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    showConfirm,
    showShortcuts,
    showRules,
    showTransfer,
    showHistory,
    showModeSwitch,
    showPdfError,
    state.gamePhase,
    canExportPdf,
    exportPdf,
    handleNewGame,
    closeAllPopups,
    openModeSwitch,
  ]);

  const duringGame: HeaderMenuItem[] = [
    {
      label: 'Transfer Game',
      icon: <ShareIcon className="h-5 w-5" />,
      shortcut: 'Shift+S',
      onSelect: () => setShowTransfer(true),
    },
    ...(canExportPdf
      ? [{ label: 'Export PDF', icon: <DownloadIcon className="h-5 w-5" />, shortcut: '⌘P', onSelect: exportPdf }]
      : []),
    { label: 'New Game', icon: <PlusIcon className="h-5 w-5" />, shortcut: 'Shift+N', onSelect: handleNewGame },
  ];
  const menuItems: HeaderMenuItem[] = [
    ...(isPlaying ? duringGame : []),
    { label: 'Game Rules', icon: <BookIcon className="h-5 w-5" />, onSelect: () => setShowRules(true) },
    { label: 'Game History', icon: <HistoryIcon className="h-5 w-5" />, onSelect: () => setShowHistory(true) },
    {
      label: 'Keyboard Shortcuts',
      icon: <KeyboardIcon className="h-5 w-5" />,
      shortcut: '?',
      needsKeyboard: true,
      onSelect: () => setShowShortcuts(true),
    },
  ];

  return (
    <>
      <header className="bg-surface flex items-center justify-between border-b border-gray-200 px-4 py-3 shadow-sm pointer-coarse:px-2 pointer-coarse:py-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0" aria-hidden="true">
            <AppIcon className="h-8 w-8" mode={state.gameMode} />
          </span>
          <h1 className="truncate text-lg font-bold text-gray-900">
            Management<span className="hidden sm:inline"> Score Pad</span>
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isPlaying && currentMode && (
            <Tooltip text="Switch game mode (Shift+M)">
              <button
                type="button"
                aria-label={`Game mode: ${currentMode.label}`}
                onClick={openModeSwitch}
                className="bg-surface inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-3"
              >
                <span className={`h-2 w-2 rounded-full ${currentMode.activeClass}`} />
                {currentMode.label}
                <ChevronDownIcon className="h-3.5 w-3.5 text-gray-500 max-[359px]:hidden" />
              </button>
            </Tooltip>
          )}
          <HeaderMenu items={menuItems} />
        </div>
      </header>

      {showRules && <GameRulesPopup onClose={() => setShowRules(false)} />}
      {showShortcuts && <KeyboardShortcutsPopup onClose={() => setShowShortcuts(false)} />}
      {showModeSwitch && <GameModeSwitchPopup onClose={() => setShowModeSwitch(false)} />}
      {showTransfer && <TransferGamePopup onClose={() => setShowTransfer(false)} />}
      {showHistory && (
        <GameHistoryPopup
          gameInProgress={gameInProgress}
          onRematch={handleRematchFromHistory}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showPdfError && (
        <Popup labelledBy="pdf-error-title" className="max-w-[min(24rem,calc(100vw-40px))]">
          <PopupHeader onClose={() => setShowPdfError(false)}>
            <h2 id="pdf-error-title" className="font-bold text-gray-900">
              PDF Not Created
            </h2>
          </PopupHeader>
          <PopupBody>
            <p className="text-sm text-gray-600" role="alert">
              Something went wrong while creating the PDF. Your game is safe. Please try again.
            </p>
          </PopupBody>
        </Popup>
      )}

      {showConfirm && (
        <Popup labelledBy="abandon-game-title" className="max-w-[min(24rem,calc(100vw-40px))]">
          <PopupHeader onClose={() => setShowConfirm(false)}>
            <h2 id="abandon-game-title" className="font-bold text-gray-900">
              Abandon Game?
            </h2>
          </PopupHeader>
          <PopupBody>
            <p className="text-sm text-gray-600">
              You have a game in progress. Starting a new game will discard all current progress.
            </p>
          </PopupBody>
          <PopupFooter className="flex gap-3">
            <button
              type="button"
              className="flex-1 rounded bg-red-500 px-4 py-2 font-medium text-white hover:bg-red-600"
              onClick={() => {
                setShowConfirm(false);
                dispatch({ type: 'RESET_GAME' });
              }}
            >
              Yes, New Game
            </button>
            <button
              type="button"
              className="flex-1 rounded bg-gray-200 px-4 py-2 font-medium text-gray-700 hover:bg-gray-300"
              onClick={() => setShowConfirm(false)}
            >
              Cancel
            </button>
          </PopupFooter>
        </Popup>
      )}
    </>
  );
}
