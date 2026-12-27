import type { ReactNode } from 'react';

import { CloseIcon } from './Icons.tsx';
import { Tooltip } from './Tooltip.tsx';

interface PopupProps {
  labelledBy: string;
  className: string;
  children: ReactNode;
}

/** Never taller than the screen: the header and footer stay in view and only the PopupBody scrolls. */
export function Popup({ labelledBy, className, children }: PopupProps) {
  return (
    <div
      className="short:p-2 fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
    >
      <div className={`bg-surface flex max-h-full w-full flex-col overflow-hidden rounded-lg shadow-xl ${className}`}>
        {children}
      </div>
    </div>
  );
}

interface PopupHeaderProps {
  onClose: () => void;
  closeTooltip?: string;
  children: ReactNode;
}

export function PopupHeader({ onClose, closeTooltip, children }: PopupHeaderProps) {
  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      className="inline-flex shrink-0 items-center justify-center text-gray-600 hover:text-gray-900 pointer-coarse:-mr-3"
      aria-label="Close"
    >
      <CloseIcon />
    </button>
  );

  return (
    <div className="short:py-1.5 short:pointer-coarse:py-0 flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3 pointer-coarse:py-1">
      {children}
      {closeTooltip ? <Tooltip text={closeTooltip}>{closeButton}</Tooltip> : closeButton}
    </div>
  );
}

interface PopupSectionProps {
  className?: string;
  children: ReactNode;
}

export function PopupBody({ className = '', children }: PopupSectionProps) {
  return (
    <div className={`short:px-4 short:py-2 min-h-0 overflow-y-auto overscroll-contain p-4 ${className}`}>
      {children}
    </div>
  );
}

export function PopupFooter({ className = '', children }: PopupSectionProps) {
  return (
    <div className={`short:border-t short:border-gray-200 short:py-2 shrink-0 px-4 pb-4 ${className}`}>{children}</div>
  );
}
