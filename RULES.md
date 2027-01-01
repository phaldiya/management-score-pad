# Management/Judgement — Game Rules ♠️ ♥️ ♣️ ♦️

## Overview

Management/Judgement is a trick-taking card game for **3–9 players**. Players predict how many tricks they'll win each round. This app tracks bids, results, and scores across all rounds.

## Seating Order

Before the first play, arrange players in **clockwise seating order** using the ← → arrows.

This matters because:

- The **dealer** rotates clockwise each round
- The dealer bids last and has a restricted bid (total bids ≠ card count)
- Wrong seating order means the wrong player gets the dealer disadvantage

## Rounds & Cards

Cards per round go from max down to 1, then back up to max.

Max cards = floor(52 ÷ players)

| Players | Max Cards | Total Rounds |
|---------|-----------|--------------|
| 3       | 17        | 33           |
| 4       | 13        | 25           |
| 5       | 10        | 19           |
| 6       | 8         | 15           |
| 7       | 7         | 13           |
| 8       | 6         | 11           |
| 9       | 5         | 9            |

## Trump Rotation

Trump suit cycles each round:

♠️ Spades → ♥️ Hearts → ♣️ Clubs → ♦️ Diamonds → repeat

## Bidding Rules

- Predict tricks you'll win (0 to card count)
- Dealer bids last — total bids **cannot** equal the card count

## Scoring

There are three modes. You can switch during a game, and every finished play is scored again.

### Power Plays ⚡

When a game starts, the app picks random plays that count double for everyone.

| Mode    | Power Plays |
|---------|-------------|
| Classic | 1           |
| Advance | 2           |
| Pro     | 3           |

- You find out just before you bid, and the card shows ⚡ from then on.
- They are always plays with a bigger hand: at least half of the biggest one.
- At least one comes in the second half of the game, and the last play is never one.
- In Pro, losses count double too.
- A streak bonus is never doubled. It stays 10.
- Switching modes keeps the same plays and only changes how many of them count.
- You can't switch to a mode that would change whether a play that has already started counts double.
- A rematch picks new ones. Games started before this rule have none.

### Classic

| Situation          | Points    | Example                |
|--------------------|-----------|------------------------|
| Bid met (bid > 0)  | bid × 10  | Bid 3, won 3 → **30** |
| Bid zero met       | 10        | Bid 0, won 0 → **10** |
| Bid missed         | 0         | Bid 3, won 5 → **0**  |

- **Last play:** its points count double.

### Advance

| Situation          | Points       | Example                |
|--------------------|--------------|------------------------|
| Bid met            | 10 + 5 × bid | Bid 3, won 3 → **25** |
| Bid zero met       | 10           | Bid 0, won 0 → **10** |
| Bid missed         | 0            | Bid 3, won 5 → **0**  |

- **Streak:** the 3rd exact bid in a row adds 10 points, and so does every one after it until you miss. An exact zero keeps the streak going, but only bids of 1 or more earn the bonus.
- **Last play:** its points count double.

### Pro

| Situation          | Points                         | Example                 |
|--------------------|--------------------------------|-------------------------|
| Bid met            | 10 + 5 × bid                   | Bid 3, won 3 → **25**  |
| Bid zero met       | 10                             | Bid 0, won 0 → **10**  |
| Bid missed         | −5 for each hand over or under | Bid 3, won 5 → **−10** |

- **Streak:** the same as in Advance.
- **Last play:** its points count double, and so do losses.

## Reading the Scoreboard

- Large number = **score** for that round. Hover over it, or tap it on a touch screen, to see how it was worked out
- Small colored badges: blue = bid, green = result
- Green cell background = bid met, red cell = missed
- **+10** tag = streak bonus, already in the score (Advance and Pro)
- ⚡ on the card = a Power Play, which counts double
- **×2** tag = the last play, which counts double
- Header shows cumulative scores, 👑 for the leader

## Winning

Highest total score after all rounds wins.
