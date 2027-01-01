import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  text: ReactNode;
  children: ReactNode;
  offset?: number;
  block?: boolean;
  /** Also opens with a tap on touch screens, where tooltips are otherwise hidden. */
  showOnTap?: boolean;
  className?: string;
}

interface Position {
  top: number;
  left: number;
}

const VIEWPORT_PADDING = 8;
const SHOW_DELAY = 300;
const CURSOR_OFFSET_X = 12;
const CURSOR_OFFSET_Y = 16;

// On touch screens the browser makes up mouse events at the last tapped spot, for example after a scroll.
function isHovering(e: React.PointerEvent): boolean {
  return e.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches;
}

export function Tooltip({
  text,
  children,
  offset = 6,
  block = false,
  showOnTap = false,
  className = '',
}: TooltipProps) {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const wasTappedRef = useRef(false);
  const wasPressedRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);

  const calculatePosition = useCallback(() => {
    const tooltip = tooltipRef.current;
    if (!tooltip) return;

    const tooltipRect = tooltip.getBoundingClientRect();

    // A finger would cover a tooltip placed at the tap, so it goes above the element instead.
    if (wasTappedRef.current && triggerRef.current) {
      const trigger = triggerRef.current.getBoundingClientRect();
      const above = trigger.top - tooltipRect.height - offset;
      const centered = trigger.left + (trigger.width - tooltipRect.width) / 2;
      const maxLeft = window.innerWidth - tooltipRect.width - VIEWPORT_PADDING;
      setPosition({
        top: above < VIEWPORT_PADDING ? trigger.bottom + offset : above,
        left: Math.max(VIEWPORT_PADDING, Math.min(centered, maxLeft)),
      });
      return;
    }

    const mx = mouseRef.current.x;
    const my = mouseRef.current.y;

    let top = my + CURSOR_OFFSET_Y;
    let left = mx + CURSOR_OFFSET_X;

    // Flip up if overflows bottom
    if (top + tooltipRect.height > window.innerHeight - VIEWPORT_PADDING) {
      top = my - tooltipRect.height - offset;
    }

    // Shift left if overflows right
    if (left + tooltipRect.width > window.innerWidth - VIEWPORT_PADDING) {
      left = mx - tooltipRect.width - CURSOR_OFFSET_X;
    }

    // Shift right if overflows left
    if (left < VIEWPORT_PADDING) {
      left = VIEWPORT_PADDING;
    }

    setPosition({ top, left });
  }, [offset]);

  useEffect(() => {
    if (visible) {
      calculatePosition();
    }
  }, [visible, calculatePosition]);

  const hide = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    setVisible(false);
    setPosition(null);
  }, []);

  useEffect(() => {
    if (!visible || !wasTappedRef.current) return;
    const hideOnOutsideTap = (e: PointerEvent) => {
      if (!triggerRef.current?.contains(e.target as Node)) hide();
    };
    document.addEventListener('pointerdown', hideOnOutsideTap);
    document.addEventListener('scroll', hide, true);
    return () => {
      document.removeEventListener('pointerdown', hideOnOutsideTap);
      document.removeEventListener('scroll', hide, true);
    };
  }, [visible, hide]);

  const showAfterDelay = () => {
    wasTappedRef.current = false;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setVisible(true), SHOW_DELAY);
  };

  // Opens on movement, not on entry: a closing popup can leave this under a mouse that is resting.
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isHovering(e)) return;
    mouseRef.current = { x: e.clientX, y: e.clientY };
    const hasMoved = e.movementX !== 0 || e.movementY !== 0;
    if (visible) calculatePosition();
    else if (hasMoved && !timerRef.current && !wasPressedRef.current) showAfterDelay();
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (!isHovering(e)) return;
    wasPressedRef.current = false;
    hide();
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isHovering(e)) return;
    wasPressedRef.current = true;
    hide();
  };

  // A touch that turns into a scroll is cancelled and never gets here.
  const handlePointerUp = (e: React.PointerEvent) => {
    if (!showOnTap || isHovering(e)) return;
    if (visible) {
      hide();
      return;
    }
    wasTappedRef.current = true;
    setVisible(true);
  };

  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: wrapper for tooltip hover/focus detection */}
      <span
        ref={triggerRef}
        className={`${block ? 'flex' : 'inline-flex'} ${className}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onFocus={showAfterDelay}
        onBlur={hide}
        aria-describedby={visible ? tooltipId : undefined}
      >
        {children}
      </span>
      {visible &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            className={`pointer-events-none fixed z-50 rounded bg-gray-800 px-2 py-1 text-xs whitespace-nowrap text-gray-50 shadow-lg transition-opacity duration-150 ${showOnTap ? '' : 'pointer-coarse:hidden'}`}
            style={{
              top: position?.top ?? -9999,
              left: position?.left ?? -9999,
              opacity: position ? 1 : 0,
            }}
          >
            {text}
          </div>,
          document.body,
        )}
    </>
  );
}
