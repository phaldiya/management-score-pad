// Safari on iPhone has no vibration API, so these do nothing there.

export function vibrateOnTap(): void {
  navigator.vibrate?.(10);
}

export function vibrateOnSuccess(): void {
  navigator.vibrate?.([15, 60, 25]);
}
