import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { canShareImages, shareOrDownloadImage } from './shareImage.ts';

const image = new Blob(['png'], { type: 'image/png' });

describe('shareImage', () => {
  const link = { href: '', download: '', click: vi.fn() };

  const stubDevice = ({ touch, share }: { touch: boolean; share?: () => Promise<void> }) => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: touch }) });
    vi.stubGlobal('navigator', share ? { share, canShare: () => true } : {});
  };

  beforeEach(() => {
    link.click.mockClear();
    vi.stubGlobal('document', { createElement: () => link });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:score');
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens the share sheet on a touch device', async () => {
    const share = vi.fn(async (_data?: ShareData) => {});
    stubDevice({ touch: true, share });
    await shareOrDownloadImage(image, 'score.png');
    expect(share.mock.calls[0][0]?.files?.[0].name).toBe('score.png');
    expect(link.click).not.toHaveBeenCalled();
  });

  it('downloads on a computer, even when the browser can share', async () => {
    const share = vi.fn(async () => {});
    stubDevice({ touch: false, share });
    expect(canShareImages()).toBe(false);
    await shareOrDownloadImage(image, 'score.png');
    expect(share).not.toHaveBeenCalled();
    expect(link.download).toBe('score.png');
    expect(link.click).toHaveBeenCalledOnce();
  });

  it('downloads when the browser cannot share files', async () => {
    stubDevice({ touch: true });
    await shareOrDownloadImage(image, 'score.png');
    expect(link.click).toHaveBeenCalledOnce();
  });

  it('does not download after the player closes the share sheet', async () => {
    stubDevice({ touch: true, share: async () => Promise.reject(new DOMException('closed', 'AbortError')) });
    await shareOrDownloadImage(image, 'score.png');
    expect(link.click).not.toHaveBeenCalled();
  });

  it('falls back to a download when sharing fails', async () => {
    stubDevice({ touch: true, share: async () => Promise.reject(new DOMException('too late', 'NotAllowedError')) });
    await shareOrDownloadImage(image, 'score.png');
    expect(link.click).toHaveBeenCalledOnce();
  });
});
