import { afterEach, describe, expect, it, vi } from 'vitest';

import { vibrateOnSuccess, vibrateOnTap } from './haptics.ts';

describe('haptics', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('vibrates where the browser supports it', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate });
    vibrateOnTap();
    vibrateOnSuccess();
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it('does nothing where the browser does not, such as Safari on iPhone', () => {
    vi.stubGlobal('navigator', {});
    expect(() => {
      vibrateOnTap();
      vibrateOnSuccess();
    }).not.toThrow();
  });
});
