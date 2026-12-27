import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { canShareFiles, shareOrDownload, todayForFileName } from './shareFile.ts';

const image = new Blob(['png'], { type: 'image/png' });

describe('shareFile', () => {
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
    await shareOrDownload(image, 'score.png');
    expect(share.mock.calls[0][0]?.files?.[0].name).toBe('score.png');
    expect(link.click).not.toHaveBeenCalled();
  });

  it('downloads on a computer, even when the browser can share', async () => {
    const share = vi.fn(async () => {});
    stubDevice({ touch: false, share });
    expect(canShareFiles('image/png')).toBe(false);
    await shareOrDownload(image, 'score.png');
    expect(share).not.toHaveBeenCalled();
    expect(link.download).toBe('score.png');
    expect(link.click).toHaveBeenCalledOnce();
  });

  it('downloads when the browser cannot share files', async () => {
    stubDevice({ touch: true });
    await shareOrDownload(image, 'score.png');
    expect(link.click).toHaveBeenCalledOnce();
  });

  it('does not download after the player closes the share sheet', async () => {
    stubDevice({ touch: true, share: async () => Promise.reject(new DOMException('closed', 'AbortError')) });
    await shareOrDownload(image, 'score.png');
    expect(link.click).not.toHaveBeenCalled();
  });

  it('falls back to a download when sharing fails', async () => {
    stubDevice({ touch: true, share: async () => Promise.reject(new DOMException('too late', 'NotAllowedError')) });
    await shareOrDownload(image, 'score.png');
    expect(link.click).toHaveBeenCalledOnce();
  });

  it('asks the browser about the type of file being shared', () => {
    const canShare = vi.fn((_data?: ShareData) => true);
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal('navigator', { canShare });
    canShareFiles('application/pdf');
    expect(canShare.mock.calls[0][0]?.files?.[0]).toMatchObject({ name: 'file.pdf', type: 'application/pdf' });
  });

  it("names files after the player's own date, even when it is already tomorrow in UTC", () => {
    vi.useFakeTimers({ now: new Date(2026, 0, 5, 23, 30) });
    expect(todayForFileName()).toBe('2026-01-05');
    vi.useRealTimers();
  });
});
