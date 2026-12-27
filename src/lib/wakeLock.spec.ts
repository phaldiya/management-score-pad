import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { keepScreenAwake } from './wakeLock.ts';

function createLock() {
  const lock = {
    released: false,
    release: vi.fn(async () => {
      lock.released = true;
    }),
  };
  return lock;
}

describe('keepScreenAwake', () => {
  let page: EventTarget & { visibilityState: DocumentVisibilityState };
  const showPage = (visibilityState: DocumentVisibilityState) => {
    page.visibilityState = visibilityState;
    page.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
    vi.stubGlobal('document', page);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does nothing when the browser has no wake lock', () => {
    vi.stubGlobal('navigator', {});
    const stop = keepScreenAwake();
    expect(() => stop()).not.toThrow();
  });

  it('holds the lock until stopped', async () => {
    const lock = createLock();
    vi.stubGlobal('navigator', { wakeLock: { request: vi.fn(async () => lock) } });
    const stop = keepScreenAwake();
    await vi.waitFor(() => expect(navigator.wakeLock.request).toHaveBeenCalledWith('screen'));
    expect(lock.release).not.toHaveBeenCalled();
    stop();
    expect(lock.release).toHaveBeenCalledOnce();
  });

  it('asks again when the player comes back to the app', async () => {
    const locks = [createLock(), createLock()];
    const request = vi.fn(async () => locks[request.mock.calls.length - 1]);
    vi.stubGlobal('navigator', { wakeLock: { request } });
    const stop = keepScreenAwake();
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1));

    locks[0].released = true;
    showPage('hidden');
    expect(request).toHaveBeenCalledTimes(1);
    showPage('visible');
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));

    stop();
    showPage('visible');
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('releases a lock that arrives after it was stopped', async () => {
    const lock = createLock();
    let grant: (value: typeof lock) => void = () => {};
    const request = vi.fn(() => new Promise<typeof lock>((resolve) => (grant = resolve)));
    vi.stubGlobal('navigator', { wakeLock: { request } });
    const stop = keepScreenAwake();
    stop();
    grant(lock);
    await vi.waitFor(() => expect(lock.release).toHaveBeenCalledOnce());
  });

  it('carries on when the phone refuses, for example in low power mode', async () => {
    const request = vi.fn(async () => Promise.reject(new DOMException('refused', 'NotAllowedError')));
    vi.stubGlobal('navigator', { wakeLock: { request } });
    const stop = keepScreenAwake();
    await vi.waitFor(() => expect(request).toHaveBeenCalledOnce());
    expect(() => stop()).not.toThrow();
  });
});
