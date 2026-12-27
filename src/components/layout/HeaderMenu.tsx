import { type FocusEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

import { MenuIcon } from '../shared/Icons.tsx';

export interface HeaderMenuItem {
  label: string;
  icon: ReactNode;
  shortcut?: string;
  needsKeyboard?: boolean;
  onSelect: () => void;
}

const KEYS_USED_IN_MENU = ['Tab', 'Shift', 'Enter', ' '];

export default function HeaderMenu({ items }: { items: HeaderMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Any other key is a game shortcut, which opens a popup of its own over the menu.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (KEYS_USED_IN_MENU.includes(e.key)) return;
      setOpen(false);
      if (e.key === 'Escape') buttonRef.current?.focus();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open]);

  // Safari doesn't focus a clicked button, so losing focus to nothing is not a sign of leaving the menu.
  const closeWhenFocusLeaves = (e: FocusEvent<HTMLElement>) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };

  const select = (item: HeaderMenuItem) => {
    setOpen(false);
    buttonRef.current?.focus();
    item.onSelect();
  };

  return (
    <nav className="relative" aria-label="Game options" onBlur={closeWhenFocusLeaves}>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(!open)}
        className="bg-surface inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-3"
      >
        <MenuIcon className="h-5 w-5" />
        <span className="hidden sm:inline">Menu</span>
      </button>
      {open && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <ul
            id={listId}
            className="bg-surface animate-fade-in absolute top-full right-0 z-40 mt-1 w-60 rounded-lg border border-gray-200 py-1 shadow-xl"
          >
            {items.map((item) => (
              <li key={item.label} className={item.needsKeyboard ? 'pointer-coarse:hidden' : ''}>
                <button
                  type="button"
                  aria-label={item.label}
                  onClick={() => select(item)}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-none"
                >
                  <span className="shrink-0 text-gray-500">{item.icon}</span>
                  <span className="flex-1">{item.label}</span>
                  {item.shortcut && (
                    <span className="text-xs font-normal text-gray-500 pointer-coarse:hidden">{item.shortcut}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </nav>
  );
}
