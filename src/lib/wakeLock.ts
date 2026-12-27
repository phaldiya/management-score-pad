/** Keeps the screen on until the returned function is called. Does nothing where the browser has no wake lock. */
export function keepScreenAwake(): () => void {
  if (!('wakeLock' in navigator)) return () => {};

  let lock: WakeLockSentinel | null = null;
  let requesting = false;
  let stopped = false;

  const acquire = async () => {
    const alreadyHeld = lock !== null && !lock.released;
    if (requesting || alreadyHeld || document.visibilityState !== 'visible') return;
    requesting = true;
    try {
      lock = await navigator.wakeLock.request('screen');
      if (stopped) await lock.release();
    } catch {
      // Refused, for example in low power mode. The game still works; the screen just sleeps as usual.
    } finally {
      requesting = false;
    }
  };

  // The browser drops the lock whenever the app goes to the background.
  document.addEventListener('visibilitychange', acquire);
  acquire();

  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', acquire);
    lock?.release().catch(() => {});
  };
}
