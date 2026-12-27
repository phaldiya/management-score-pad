import { useEffect } from 'react';

import { Kbd } from './Kbd.tsx';
import { Popup, PopupHeader } from './Popup.tsx';

interface KeyboardShortcutsPopupProps {
  onClose: () => void;
}

const shortcuts = [
  { label: 'Next Action', keys: ['N'], description: 'Start Play / Enter Results / Next Play' },
  { label: 'Play Details', keys: ['P'], description: 'View current play details' },
  { label: 'Export PDF', keys: ['⌘', 'P'], description: 'Save or share the scoreboard as a PDF' },
  { label: 'Transfer Game', keys: ['Shift', 'S'], description: 'Share game to another device' },
  { label: 'Game Mode', keys: ['Shift', 'M'], description: 'Switch between Classic, Advance and Pro' },
  { label: 'New Game', keys: ['Shift', 'N'], description: 'Start a new game' },
  { label: 'Delete Last Play', keys: ['Shift', 'D'], description: 'Delete the last completed play' },
  { label: 'Close Popup', keys: ['Esc'], description: 'Dismiss any open dialog' },
  { label: 'Show This Help', keys: ['?'], description: 'Open keyboard shortcuts' },
] as const;

export function KeyboardShortcutsPopup({ onClose }: KeyboardShortcutsPopupProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <Popup labelledBy="keyboard-shortcuts-title" className="max-w-[min(24rem,calc(100vw-40px))]">
      <PopupHeader onClose={onClose}>
        <h2 id="keyboard-shortcuts-title" className="font-bold text-gray-900">
          Keyboard Shortcuts
        </h2>
      </PopupHeader>
      <ul className="min-h-0 divide-y divide-gray-100 overflow-y-auto overscroll-contain">
        {shortcuts.map((shortcut) => (
          <li key={shortcut.label} className="flex items-center justify-between px-4 py-3">
            <div>
              <div className="text-sm font-medium text-gray-900">{shortcut.label}</div>
              <div className="text-xs text-gray-700">{shortcut.description}</div>
            </div>
            <div className="flex items-center gap-1">
              {shortcut.keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Popup>
  );
}
