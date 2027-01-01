import type { AppState, GameRound, Player, ScoringGame, Suit } from '../types/index.ts';
import { isSuitRed, POWER_PLAY_PATH, SUIT_SYMBOLS } from './gameLogic.ts';
import { createImagePdf } from './imagePdf.ts';
import { getCumulativeScore, getDoubleReason } from './scoreCalculation.ts';
import { shareOrDownload, todayForFileName } from './shareFile.ts';

interface ScoreCell {
  status: 'made' | 'missed' | 'playing';
  score: string;
  bidAndWon: string;
  isDealer: boolean;
}

interface ScoreTable {
  players: { name: string; total: number; isLeader: boolean }[];
  plays: { cardCount: number; trump: Suit; isPowerPlay: boolean; cells: (ScoreCell | null)[] }[];
}

export function buildScoreTable(players: Player[], rounds: GameRound[], game: ScoringGame): ScoreTable {
  const lastCompleted = rounds.findLastIndex((round) => round.phase === 'completed');
  const totals = players.map((player) => getCumulativeScore(rounds, player.id, lastCompleted));
  const topScore = Math.max(...totals);

  return {
    players: players.map(({ name }, i) => ({
      name,
      total: totals[i],
      isLeader: topScore > 0 && totals[i] === topScore,
    })),
    plays: rounds.map(({ gameIndex, cardCount, trump, phase, playerData }) => ({
      cardCount,
      trump,
      isPowerPlay: getDoubleReason(gameIndex, game) === 'power-play',
      cells: players.map((player) => {
        const data = playerData.find((d) => d.playerId === player.id);
        if (!data) return null;
        const { bid, result, score, isDealer } = data;
        if (phase !== 'completed') return { status: 'playing', score: '–', bidAndWon: `${bid} / –`, isDealer };
        return {
          status: (score ?? 0) > 0 ? 'made' : 'missed',
          score: String(score ?? 0),
          bidAndWon: `${bid} / ${result}`,
          isDealer,
        };
      }),
    })),
  };
}

// Sizes are in points on an A4 page.
const PAGE = { short: 595, long: 842 };
const MARGIN = 28;
const TITLE_HEIGHT = 44;
const NAMES_HEIGHT = 36;
const FOOTER_HEIGHT = 20;
const MAX_ROW_HEIGHT = 26;
const PLAY_COLUMN_WIDTH = 44;
const DEALER_MARK_WIDTH = 14;
const MAX_PLAYERS_UPRIGHT = 6;
const PIXELS_PER_POINT = 3;

const STATUS_STYLES = {
  made: { background: '#f0fdf4', color: '#15803d', mark: '✓ ' },
  missed: { background: '#fef2f2', color: '#dc2626', mark: '✕ ' },
  playing: { background: '#fefce8', color: '#111827', mark: '' },
};

interface PageSize {
  width: number;
  height: number;
}

interface TextStyle {
  size: number;
  color: string;
  bold?: boolean;
  align?: CanvasTextAlign;
  maxWidth?: number;
}

/** The longest game, 33 plays for 3 players, still fits on one page. */
function drawScoreTable(
  ctx: CanvasRenderingContext2D,
  table: ScoreTable,
  subtitle: string,
  legend: string[],
  page: PageSize,
) {
  const text = (value: string, x: number, y: number, { size, color, bold, align = 'center', maxWidth }: TextStyle) => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, maxWidth);
  };
  const box = (x: number, y: number, width: number, height: number, background: string) => {
    ctx.fillStyle = background;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x, y, width, height);
  };

  const bolt = (x: number, y: number, size: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = '#d97706';
    ctx.fill(new Path2D(POWER_PLAY_PATH));
    ctx.restore();
  };

  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 0.75;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, page.width, page.height);

  text('Management Score Pad', page.width / 2, MARGIN + 8, { size: 16, color: '#111827', bold: true });
  text(subtitle, page.width / 2, MARGIN + 27, { size: 9, color: '#6b7280' });

  const top = MARGIN + TITLE_HEIGHT;
  const columnWidth = (page.width - 2 * MARGIN - PLAY_COLUMN_WIDTH) / table.players.length;
  const columnStart = (index: number) => MARGIN + PLAY_COLUMN_WIDTH + index * columnWidth;

  box(MARGIN, top, PLAY_COLUMN_WIDTH, NAMES_HEIGHT, '#f3f4f6');
  text('PLAY', MARGIN + PLAY_COLUMN_WIDTH / 2, top + NAMES_HEIGHT / 2, { size: 8, color: '#6b7280', bold: true });
  table.players.forEach(({ name, total, isLeader }, i) => {
    const center = columnStart(i) + columnWidth / 2;
    box(columnStart(i), top, columnWidth, NAMES_HEIGHT, '#f3f4f6');
    text(`${isLeader ? '👑 ' : ''}${name}`, center, top + 12, {
      size: 10,
      color: '#111827',
      bold: true,
      maxWidth: columnWidth - 8,
    });
    text(String(total), center, top + 26, { size: 11, color: '#2563eb', bold: true });
  });

  const firstRow = top + NAMES_HEIGHT;
  const spaceForRows = page.height - firstRow - FOOTER_HEIGHT - MARGIN;
  const rowHeight = Math.min(MAX_ROW_HEIGHT, spaceForRows / table.plays.length);
  table.plays.forEach(({ cardCount, trump, isPowerPlay, cells }, row) => {
    const y = firstRow + row * rowHeight;
    const middle = y + rowHeight / 2;
    box(MARGIN, y, PLAY_COLUMN_WIDTH, rowHeight, '#ffffff');
    text(String(cardCount), MARGIN + 18, middle, { size: 11, color: '#111827', bold: true, align: 'right' });
    // The variation selector keeps phones from swapping the suit for an emoji.
    text(`${SUIT_SYMBOLS[trump]}\uFE0E`, MARGIN + 21, middle, {
      size: 12,
      color: isSuitRed(trump) ? '#dc2626' : '#111827',
      align: 'left',
    });
    if (isPowerPlay) bolt(MARGIN + 32, middle - 5, 10);

    cells.forEach((cell, i) => {
      const x = columnStart(i);
      const center = x + (columnWidth - DEALER_MARK_WIDTH) / 2;
      const { background, color, mark } = STATUS_STYLES[cell?.status ?? 'playing'];
      box(x, y, columnWidth, rowHeight, background);
      if (!cell) return;
      text(`${mark}${cell.score}`, center - 1, middle, { size: 11, color, bold: true, align: 'right' });
      text(cell.bidAndWon, center + 7, middle, { size: 9, color: '#4b5563', align: 'left' });
      if (cell.isDealer) {
        ctx.beginPath();
        ctx.arc(x + columnWidth - 9, middle, 5, 0, 2 * Math.PI);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        text('D', x + columnWidth - 9, middle + 0.5, { size: 7, color: '#ffffff', bold: true });
      }
    });
  });

  const legendTop = firstRow + table.plays.length * rowHeight + 12;
  legend.forEach((line, i) => {
    text(line, MARGIN, legendTop + i * 11, { size: 8, color: '#6b7280', align: 'left' });
  });
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Empty picture'))), 'image/jpeg', 0.92);
  });
}

export async function exportScoreboardPdf(state: AppState, modeLabel: string) {
  const { players, rounds } = state;
  const isUpright = players.length <= MAX_PLAYERS_UPRIGHT;
  const page: PageSize = isUpright
    ? { width: PAGE.short, height: PAGE.long }
    : { width: PAGE.long, height: PAGE.short };

  const canvas = document.createElement('canvas');
  canvas.width = page.width * PIXELS_PER_POINT;
  canvas.height = page.height * PIXELS_PER_POINT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Drawing is not available');
  ctx.scale(PIXELS_PER_POINT, PIXELS_PER_POINT);

  const table = buildScoreTable(players, rounds, state);
  const legend = ['Each box shows the score, then bid / won. D marks the dealer.'];
  legend.push(
    table.plays.some((play) => play.isPowerPlay)
      ? 'A lightning bolt marks a Power Play. Power Plays and the last play count double.'
      : 'The last play counts double.',
  );
  if (state.gameMode !== 'classic') {
    legend.push('Bids of 1 or more score 10 extra from the 3rd exact bid in a row.');
  }
  const date = new Date().toLocaleDateString(undefined, { dateStyle: 'medium' });
  drawScoreTable(ctx, table, `${modeLabel} scoring · Saved ${date}`, legend, page);

  const jpeg = new Uint8Array(await (await toJpeg(canvas)).arrayBuffer());
  const pdf = createImagePdf(
    { jpeg, pixelWidth: canvas.width, pixelHeight: canvas.height, ...page },
    'Management Score Pad',
  );
  await shareOrDownload(pdf, `management-${todayForFileName()}-scoreboard.pdf`);
}
