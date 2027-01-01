import type { AppState, GameMode, GameRound } from '../types/index.ts';
import { AVATAR_CATEGORIES } from './avatars.ts';
import { BitReader, BitWriter, bitsFor } from './bitStream.ts';
import {
  generateCardSequence,
  getMaxCardsPerPlayer,
  getTotalGames,
  getTrumpForGame,
  MIN_PLAYERS,
} from './gameLogic.ts';
import { scoreRounds } from './scoreCalculation.ts';

/*
 * Packs a game into as few bytes as possible, so a share link stays short enough for chat apps to link in full and for
 * a QR code to hold a finished game. Only what can't be recalculated is stored: card counts, trumps, scores and player
 * ids are rebuilt on import.
 *
 * Shared links outlive the app version that made them. Any layout change needs a new COMPACT_VERSION, and GAME_MODES,
 * the avatar categories and the avatars in each category are stored by position, so only ever append to them.
 */
const COMPACT_VERSION = 2;
// The same layout followed by the Power Plays. Games from before Power Plays still use version 2.
const POWER_PLAY_VERSION = 3;
const POWER_PLAY_COUNT_BITS = 2;
const VERSION_BITS = 4;

const GAME_MODES: GameMode[] = ['classic', 'advance', 'pro'];
const MODE_BITS = 2;

// One card each. Links made before games were limited to MAX_PLAYERS can hold more players than that.
const MAX_SHARED_PLAYERS = 52;
const COUNT_BITS = 6;

const AVATAR_CATEGORY_BITS = 3;
const AVATAR_INDEX_BITS = 5;
const CUSTOM_AVATAR = 2 ** AVATAR_CATEGORY_BITS - 1;

const CHECKSUM_BYTES = 2;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UUID_DIGITS = 32;

function writeText(writer: BitWriter, text: string): void {
  for (const byte of new TextEncoder().encode(text)) {
    writer.write(byte, 8);
  }
  writer.write(0, 8);
}

function readText(reader: BitReader): string {
  const bytes: number[] = [];
  for (let byte = reader.read(8); byte !== 0; byte = reader.read(8)) {
    bytes.push(byte);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
}

// Always a UUID, never free text: the id becomes part of a localStorage key, so a crafted link could otherwise name one
// of the app's own keys and overwrite it.
function writeGameId(writer: BitWriter, gameId: string): void {
  if (!UUID_PATTERN.test(gameId)) throw new Error('Game id is not a UUID');
  for (const digit of gameId.replaceAll('-', '')) {
    writer.write(Number.parseInt(digit, 16), 4);
  }
}

function readGameId(reader: BitReader): string {
  const hex = Array.from({ length: UUID_DIGITS }, () => reader.read(4).toString(16)).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function writeAvatar(writer: BitWriter, avatar: string): void {
  const category = AVATAR_CATEGORIES.findIndex((c) => c.avatars.includes(avatar));
  if (category === -1) {
    writer.write(CUSTOM_AVATAR, AVATAR_CATEGORY_BITS);
    writeText(writer, avatar);
    return;
  }
  writer.write(category, AVATAR_CATEGORY_BITS);
  writer.write(AVATAR_CATEGORIES[category].avatars.indexOf(avatar), AVATAR_INDEX_BITS);
}

function readAvatar(reader: BitReader): string {
  const category = reader.read(AVATAR_CATEGORY_BITS);
  if (category === CUSTOM_AVATAR) return readText(reader);
  const avatar = AVATAR_CATEGORIES[category]?.avatars[reader.read(AVATAR_INDEX_BITS)];
  if (!avatar) throw new Error('Unknown avatar');
  return avatar;
}

function checksum(bytes: Uint8Array): number {
  return bytes.reduce((sum, byte) => (sum * 31 + byte) % 65521, 1);
}

export function isCompactGame(bytes: Uint8Array): boolean {
  return [COMPACT_VERSION, POWER_PLAY_VERSION].includes(bytes[0] >> (8 - VERSION_BITS));
}

export function encodeCompactGame(state: AppState): Uint8Array {
  const { players, rounds, powerPlays } = state;
  const writer = new BitWriter();

  writer.write(powerPlays.length > 0 ? POWER_PLAY_VERSION : COMPACT_VERSION, VERSION_BITS);
  writer.write(GAME_MODES.indexOf(state.gameMode), MODE_BITS);
  writeGameId(writer, state.gameId ?? '');

  writer.write(players.length, COUNT_BITS);
  for (const player of players) {
    writeText(writer, player.name);
    writeAvatar(writer, player.avatar);
  }

  // Only the latest round can still be in progress, so one flag covers every round.
  const isLastCompleted = rounds.at(-1)?.phase === 'completed';
  writer.write(rounds.length, COUNT_BITS);
  writer.write(isLastCompleted ? 1 : 0, 1);

  rounds.forEach((round, i) => {
    const plays = players.map((p) => round.playerData.find((pd) => pd.playerId === p.id));
    const width = bitsFor(round.cardCount);
    writer.write(
      plays.findIndex((play) => play?.isDealer),
      bitsFor(players.length - 1),
    );
    for (const play of plays) writer.write(play?.bid ?? 0, width);
    if (i < rounds.length - 1 || isLastCompleted) {
      for (const play of plays) writer.write(play?.result ?? 0, width);
    }
  });

  if (powerPlays.length > 0) {
    writer.write(powerPlays.length, POWER_PLAY_COUNT_BITS);
    for (const gameIndex of powerPlays) writer.write(gameIndex, COUNT_BITS);
  }

  const body = writer.toBytes();
  const sum = checksum(body);
  return new Uint8Array([...body, sum >> 8, sum & 0xff]);
}

export function decodeCompactGame(bytes: Uint8Array): AppState {
  const body = bytes.slice(0, -CHECKSUM_BYTES);
  const [high, low] = bytes.slice(-CHECKSUM_BYTES);
  if (checksum(body) !== ((high << 8) | low)) throw new Error('Game data is incomplete or corrupted');

  const reader = new BitReader(body);
  const hasPowerPlays = reader.read(VERSION_BITS) === POWER_PLAY_VERSION;
  const gameMode = GAME_MODES[reader.read(MODE_BITS)];
  if (!gameMode) throw new Error('Unknown game mode');
  const gameId = readGameId(reader);

  const playerCount = reader.read(COUNT_BITS);
  if (playerCount < MIN_PLAYERS || playerCount > MAX_SHARED_PLAYERS) throw new Error('Unsupported number of players');
  const players = Array.from({ length: playerCount }, (_, i) => ({
    id: `p${i + 1}`,
    name: readText(reader),
    avatar: readAvatar(reader),
  }));

  const maxCardsPerPlayer = getMaxCardsPerPlayer(playerCount);
  const cardSequence = generateCardSequence(maxCardsPerPlayer);
  const totalGames = getTotalGames(maxCardsPerPlayer);

  const roundCount = reader.read(COUNT_BITS);
  if (roundCount > totalGames) throw new Error('More rounds than the game has');
  const isLastCompleted = reader.read(1) === 1;

  const rounds = Array.from({ length: roundCount }, (_, gameIndex): GameRound => {
    const cardCount = cardSequence[gameIndex];
    const isCompleted = gameIndex < roundCount - 1 || isLastCompleted;
    const readCounts = () => players.map(() => reader.read(bitsFor(cardCount)));

    const dealer = reader.read(bitsFor(playerCount - 1));
    const bids = readCounts();
    const results = isCompleted ? readCounts() : null;

    const playerData = players.map((p, i) => ({
      playerId: p.id,
      bid: bids[i],
      result: results?.[i] ?? null,
      score: null,
      isDealer: i === dealer,
    }));
    return {
      gameIndex,
      gameNumber: gameIndex + 1,
      cardCount,
      trump: getTrumpForGame(gameIndex),
      phase: isCompleted ? 'completed' : 'in_progress',
      playerData,
    };
  });

  const powerPlays = hasPowerPlays
    ? Array.from({ length: reader.read(POWER_PLAY_COUNT_BITS) }, () => reader.read(COUNT_BITS))
    : [];

  return {
    gameId,
    gamePhase: 'playing',
    gameMode,
    players,
    rounds: scoreRounds(rounds, { gameMode, totalGames, powerPlays }),
    currentRoundIndex: rounds.length - 1,
    cardSequence,
    maxCardsPerPlayer,
    totalGames,
    powerPlays,
  };
}
