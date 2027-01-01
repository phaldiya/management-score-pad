# Management Score Pad

[![Deploy to GitHub Pages](https://github.com/phaldiya/management-score-pad/actions/workflows/deploy.yml/badge.svg)](https://github.com/phaldiya/management-score-pad/actions/workflows/deploy.yml) [![GitHub Pages](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://phaldiya.github.io/management-score-pad/) [![Coverage](https://img.shields.io/badge/unit%20test%20coverage-74%25-yellowgreen)](https://github.com/phaldiya/management-score-pad) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT) [![TypeScript](https://img.shields.io/badge/TypeScript-7-blue?logo=typescript)](https://www.typescriptlang.org/) [![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev/) [![Bun](https://img.shields.io/badge/Bun-runtime-f9f1e1?logo=bun)](https://bun.sh/)

Score tracking app for the **Management** (a.k.a. **Judgement** or **Kachuful**) card game, part of the **Oh Hell** family. Enter player names, track bids and results round by round, and see live cumulative standings with automatic score calculation.

## Game Rules

| Rule | Detail |
|---|---|
| Players | 3–9 |
| Max cards per player | `floor(52 / numPlayers)` |
| Card sequence | `y, y-1, ..., 2, 1, 2, ..., y-1, y` (total `2y - 1` rounds) |
| Trump rotation | Spades -> Hearts -> Clubs -> Diamonds (repeating) |
| Bid constraint | Total bids across all players != card count |
| Result constraint | Total results across all players = card count |

### Scoring

| Situation | Classic | Advance | Pro |
|---|---|---|---|
| Exact bid | `bid * 10` | `10 + 5 * bid` | `10 + 5 * bid` |
| Exact zero bid | `10` | `10` | `10` |
| Missed bid | `0` | `0` | `-5` for each hand over or under |
| 3rd exact bid in a row, and each one after it until a miss | - | `+10` for bids of 1 or more | `+10` for bids of 1 or more |
| Power Plays ⚡, picked at random | 1 play counts double | 2 plays count double | 3 plays count double |
| Last play of the game | Counts double | Counts double | Counts double |

An exact zero keeps a streak going without earning the bonus, and the bonus itself is never doubled. See [RULES.md](RULES.md) for the full rules with examples.

## Features

- 3–9 player support with dynamic add/remove and reorder before first round
- Visual playing card display with trump suit and card count
- Bid entry with validation (total bids cannot equal card count)
- Result entry with validation (total results must equal card count)
- Automatic score calculation and cumulative standings
- Hover over or tap any score to see how it was worked out
- Classic, Advance and Pro scoring modes, switchable from the header until it would change a Power Play that has started
- Random Power Plays ⚡ that count double for everyone, announced just before the bids, and a last play that always counts double
- Advance and Pro add streak bonuses, and Pro adds penalties for missed bids
- Correct the bids or results of any finished round, with every total updated
- Crown indicator for the current leader
- Dealer rotation tracking
- Game restore from localStorage on page reload
- Transfer game to another device via QR code or shareable link
- Import transferred game with validation and active-game warnings
- Export the scoreboard as a PDF: share it from a phone or download it on a computer
- Winner celebration with confetti animation on game completion

## Tech Stack

- **Runtime**: Bun
- **Build**: Vite 8 + @vitejs/plugin-react
- **Framework**: React 19 + TypeScript 7
- **Routing**: react-router 8 (HashRouter)
- **State**: useReducer + Context API + localStorage
- **Styling**: Tailwind CSS v4
- **Forms**: react-hook-form + zod
- **Lint/Format**: Biome 2.6

## Getting Started

```bash
bun install
bun run dev
```

App runs at [http://localhost:5005/management-score-pad/](http://localhost:5005/management-score-pad/).

## Testing

- **Unit**: Vitest — `bun run test`
- **E2E**: Playwright — `bun run e2e`
- **Verify all**: `bun run verify` (lint + format + unit + E2E)

| Command | Description |
|---|---|
| `bun run test` | Run all unit tests |
| `bun run test:watch` | Run unit tests in watch mode |
| `bun run test:smoke` | Run the unit tests (used by the pre-commit hook) |
| `bun run test:coverage` | Run unit tests with coverage |
| `bun run e2e` | Run all E2E tests |
| `bun run e2e:functional` | Run functional E2E tests |
| `bun run e2e:visual` | Run visual regression E2E tests |
| `bun run e2e:update-snapshots` | Update visual regression snapshots |
| `bun run e2e:ui` | Open Playwright UI mode |

## Scripts

| Command | Description |
|---|---|
| `bun run dev` | Start dev server |
| `bun run build` | Type-check and build for production |
| `bun run preview` | Preview production build |
| `bun run lint` | Lint and auto-fix with Biome |
| `bun run lint:check` | Check lint without fixing |
| `bun run format` | Format with Biome |
| `bun run verify` | Run lint, format check, unit tests and E2E tests |
| `bun run setup-hooks` | Install git hooks |
