import { useEffect } from 'react';

import { AVATAR_CATEGORIES, getAvatarDataUri } from '../../lib/avatars.ts';
import { Popup, PopupBody, PopupHeader } from './Popup.tsx';

interface AvatarPickerProps {
  selected: string;
  onSelect: (avatar: string) => void;
  onClose: () => void;
  playerName: string;
}

export default function AvatarPicker({ selected, onSelect, onClose, playerName }: AvatarPickerProps) {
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
    <Popup labelledBy="avatar-picker-title" className="max-w-[min(28rem,calc(100vw-40px))]">
      <PopupHeader onClose={onClose} closeTooltip="Close">
        <h2 id="avatar-picker-title" className="font-bold text-gray-900">
          Pick an avatar for {playerName}
        </h2>
      </PopupHeader>
      <PopupBody>
        {AVATAR_CATEGORIES.map((cat) => (
          <div key={cat.label} className="mb-3 last:mb-0">
            <span className="mb-1 block text-[10px] font-semibold tracking-wider text-gray-600 uppercase">
              {cat.label}
            </span>
            <div className="grid grid-cols-10 gap-1.5 pointer-coarse:grid-cols-[repeat(auto-fill,minmax(44px,1fr))]">
              {cat.avatars.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  aria-label={`Select ${avatar} avatar`}
                  onClick={() => {
                    onSelect(avatar);
                    onClose();
                  }}
                  className={`aspect-square w-full overflow-hidden rounded-full border-2 transition-all ${
                    selected === avatar
                      ? 'border-blue-500 ring-2 ring-blue-200'
                      : 'border-transparent hover:border-gray-300'
                  }`}
                >
                  <img
                    src={getAvatarDataUri(avatar)}
                    alt={avatar}
                    className="h-full w-full object-cover dark:bg-gray-700"
                  />
                </button>
              ))}
            </div>
          </div>
        ))}
      </PopupBody>
    </Popup>
  );
}
