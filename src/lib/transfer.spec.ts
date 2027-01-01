import { deflateSync } from 'node:zlib';

import { describe, expect, it, vi } from 'vitest';

vi.mock('qrcode', () => ({
  default: {
    toCanvas: vi.fn().mockResolvedValue(undefined),
  },
}));

import type { AppState } from '../types/index.ts';
import { buildTransferUrl, compressState, decompressState, generateQrDataUrl } from './transfer.ts';

function legacyEncode(payload: unknown, compress = false): string {
  const bytes = Buffer.from(JSON.stringify(payload));
  return (compress ? deflateSync(bytes) : bytes).toString('base64url');
}

const mockState: AppState = {
  gameId: '3f2b8c1e-5d47-4a96-b0c8-7e1d2f3a4b5c',
  gamePhase: 'playing',
  gameMode: 'classic',
  players: [
    { id: 'p1', name: 'Alice', avatar: 'bottts:seed1' },
    { id: 'p2', name: 'Bob', avatar: 'croodles:seed2' },
    { id: 'p3', name: 'Charlie', avatar: 'pixelArt:seed3' },
  ],
  rounds: [
    {
      gameIndex: 0,
      gameNumber: 1,
      cardCount: 17,
      trump: 'spades',
      phase: 'completed',
      playerData: [
        { playerId: 'p1', bid: 5, result: 5, score: 50, isDealer: true },
        { playerId: 'p2', bid: 0, result: 0, score: 10, isDealer: false },
        { playerId: 'p3', bid: 9, result: 12, score: 0, isDealer: false },
      ],
    },
  ],
  currentRoundIndex: 0,
  cardSequence: [
    17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  ],
  maxCardsPerPlayer: 17,
  totalGames: 33,
  powerPlays: [],
};

describe('transfer', () => {
  describe('compressState / decompressState', () => {
    it('round-trips state correctly', async () => {
      const encoded = compressState(mockState);
      const decoded = await decompressState(encoded);
      expect(decoded).toEqual(mockState);
    });

    it('produces a base64url-safe string', () => {
      const encoded = compressState(mockState);
      expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it('rejects corrupted data', async () => {
      await expect(decompressState('not-valid-data!!!')).rejects.toThrow();
    });

    it('rejects malformed state (missing required fields)', async () => {
      const bad = { v: 1, state: { gameId: null } };
      const encoded = legacyEncode(bad);
      await expect(decompressState(encoded)).rejects.toThrow();
    });

    it('handles trailing whitespace and garbage text', async () => {
      const encoded = compressState(mockState);
      const withGarbage = `${encoded} Join game: Alice, Bob, Charlie (Round 1/33)`;
      const decoded = await decompressState(withGarbage);
      expect(decoded).toEqual(mockState);
    });

    it('handles dot-terminated encoded string (transfer URL format)', async () => {
      const encoded = compressState(mockState);
      const decoded = await decompressState(`${encoded}.`);
      expect(decoded).toEqual(mockState);
    });

    it('handles dot-terminated string with appended garbage', async () => {
      const encoded = compressState(mockState);
      const withGarbage = `${encoded}.Join game: Alice, Bob, Charlie (Round 1/33)`;
      const decoded = await decompressState(withGarbage);
      expect(decoded).toEqual(mockState);
    });

    it('handles URL-encoded garbage after dot terminator', async () => {
      const encoded = compressState(mockState);
      const withGarbage = `${encoded}.Join%20game:%2012,%2034,%2056%20(Round%202/33)`;
      const decoded = await decompressState(withGarbage);
      expect(decoded).toEqual(mockState);
    });

    it('handles trailing newline and text', async () => {
      const encoded = compressState(mockState);
      const withGarbage = `${encoded}\nJoin game: Alice, Bob, Charlie`;
      const decoded = await decompressState(withGarbage);
      expect(decoded).toEqual(mockState);
    });

    it('still opens links shared before the compact format', async () => {
      const decoded = await decompressState(`${legacyEncode({ v: 1, state: mockState }, true)}.`);
      expect(decoded).toEqual(mockState);
    });

    it('still opens links shared before Power Plays, and keeps making them for games without one', async () => {
      const shared =
        'IPyuMHl1HSpawyH4dLzpLXA0FsaWNlAOxN7o6OjmdObKyshiAITexAHY3Jvb2RsZXM6c2VlZDIAQ2hhcmxpZQDuDS8MrYguTodObKyshmAAwoElAwO5m';
      expect(await decompressState(`${shared}.`)).toEqual(mockState);
      expect(compressState(mockState)).toBe(shared);
    });

    it('opens an old-format link from before Power Plays without any', async () => {
      const { powerPlays: _omitted, ...olderState } = mockState;
      const decoded = await decompressState(legacyEncode({ v: 1, state: olderState }));
      expect(decoded.powerPlays).toEqual([]);
    });

    it('rejects a link that was cut off, wherever the cut is', async () => {
      const encoded = compressState(mockState);
      for (let length = 1; length < encoded.length; length++) {
        await expect(decompressState(encoded.slice(0, length))).rejects.toThrow();
      }
    });

    it('rejects an old-format link whose game id would overwrite saved data', async () => {
      const encoded = legacyEncode({ v: 1, state: { ...mockState, gameId: 'history' } });
      await expect(decompressState(encoded)).rejects.toThrow();
    });

    it('defaults gameMode to classic for payloads from before game modes existed', async () => {
      const { gameMode: _omitted, ...legacyState } = mockState;
      const legacy = { v: 1, state: legacyState };
      const encoded = legacyEncode(legacy);
      const decoded = await decompressState(encoded);
      expect(decoded.gameMode).toBe('classic');
    });

    it('round-trips advance gameMode', async () => {
      const advanceState: AppState = { ...mockState, gameMode: 'advance' };
      const encoded = compressState(advanceState);
      const decoded = await decompressState(encoded);
      expect(decoded.gameMode).toBe('advance');
    });

    it('round-trips pro gameMode', async () => {
      const proState: AppState = { ...mockState, gameMode: 'pro' };
      const encoded = compressState(proState);
      const decoded = await decompressState(encoded);
      expect(decoded.gameMode).toBe('pro');
    });

    it('rejects wrong version', async () => {
      const bad = { v: 99, state: mockState };
      const encoded = legacyEncode(bad);
      await expect(decompressState(encoded)).rejects.toThrow();
    });
  });

  describe('buildTransferUrl', () => {
    it('produces a URL with #/import?d= fragment and dot terminator', () => {
      // Mock window.location.href
      const original = globalThis.window;
      globalThis.window = { location: { href: 'https://example.com/app/#/game' } } as unknown as Window &
        typeof globalThis;

      const url = buildTransferUrl(mockState);
      expect(url).toMatch(/^https:\/\/example\.com\/app\/#\/import\?d=.+\.$/);

      globalThis.window = original;
    });

    it('encoded data in URL can be decompressed back', async () => {
      globalThis.window = { location: { href: 'https://example.com/#/game' } } as unknown as Window & typeof globalThis;

      const url = buildTransferUrl(mockState);
      const encoded = url.split('d=')[1];
      const decoded = await decompressState(encoded);
      expect(decoded).toEqual(mockState);

      delete (globalThis as Record<string, unknown>).window;
    });
  });

  describe('generateQrDataUrl', () => {
    it('returns null for URLs exceeding max length', async () => {
      const longUrl = `https://example.com/${'a'.repeat(1200)}`;
      const result = await generateQrDataUrl(longUrl);
      expect(result).toBeNull();
    });

    it('generates a data URL for a valid short URL', async () => {
      const mockCtx = {
        fillStyle: '',
        beginPath: vi.fn(),
        roundRect: vi.fn(),
        fill: vi.fn(),
        drawImage: vi.fn(),
      };
      const mockCanvas = {
        getContext: vi.fn(() => mockCtx),
        toDataURL: vi.fn(() => 'data:image/png;base64,mockqr'),
      };
      globalThis.document = {
        createElement: vi.fn(() => mockCanvas),
      } as unknown as Document;

      // Mock Image constructor — simulate logo load failure (catch branch)
      globalThis.Image = vi.fn().mockImplementation(() => {
        const img = { onload: null as (() => void) | null, onerror: null as (() => void) | null, src: '' };
        setTimeout(() => img.onerror?.(), 0);
        return img;
      }) as unknown as typeof Image;

      const result = await generateQrDataUrl('https://example.com/short');
      expect(result).toBe('data:image/png;base64,mockqr');
      expect(mockCanvas.getContext).toHaveBeenCalledWith('2d');
      expect(mockCtx.beginPath).toHaveBeenCalled();
      expect(mockCtx.fill).toHaveBeenCalled();

      delete (globalThis as Record<string, unknown>).document;
      delete (globalThis as Record<string, unknown>).Image;
    });

    it('works when canvas context is null', async () => {
      const mockCanvas = {
        getContext: vi.fn(() => null),
        toDataURL: vi.fn(() => 'data:image/png;base64,nologo'),
      };
      globalThis.document = {
        createElement: vi.fn(() => mockCanvas),
      } as unknown as Document;

      const result = await generateQrDataUrl('https://example.com/test');
      expect(result).toBe('data:image/png;base64,nologo');

      delete (globalThis as Record<string, unknown>).document;
    });
  });
});
