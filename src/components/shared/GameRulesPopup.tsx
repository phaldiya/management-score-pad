import { useEffect, useState } from 'react';

import { getMaxCardsPerPlayer, getTotalGames, isSuitRed, MAX_PLAYERS, MIN_PLAYERS } from '../../lib/gameLogic.ts';
import { generateQrDataUrl } from '../../lib/transfer.ts';
import { DoublePointsTag, PowerPlayBadge, StreakBonusTag } from '../game/ScoreTags.tsx';
import { AppIcon, SuitIcon } from './Icons.tsx';
import { Popup, PopupHeader } from './Popup.tsx';

interface GameRulesPopupProps {
  onClose: () => void;
}

const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'] as const;

const PLAYER_COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

const TABS = ['Setup', 'Gameplay', 'Scoring', 'Share'] as const;
type Tab = (typeof TABS)[number];

function TrumpRotationDiagram() {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {SUITS.map((suit, i) => (
        <span key={suit} className="flex items-center gap-1.5">
          {i > 0 && (
            <span className="text-xs text-gray-400" aria-hidden="true">
              &rarr;
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full py-1 pr-1 pl-1.5 sm:pr-2 ${isSuitRed(suit) ? 'bg-red-50 text-red-600 dark:text-red-400' : 'bg-gray-100 text-gray-900'}`}
          >
            <SuitIcon suit={suit} className="h-4 w-4" />
            <span className="hidden text-xs font-medium sm:inline">{suit.charAt(0).toUpperCase() + suit.slice(1)}</span>
          </span>
        </span>
      ))}
      <span className="text-xs text-gray-400" aria-hidden="true">
        &rarr;
      </span>
      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400">
        &#8635;<span className="hidden sm:inline">Repeat</span>
      </span>
    </div>
  );
}

function SetupTab() {
  return (
    <div className="space-y-4">
      {/* Overview */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Overview</h3>
        <p className="text-gray-600">
          Management/Judgement is a trick-taking card game. Players predict how many tricks they'll win each round. This
          app tracks bids, results, and scores across all rounds.
        </p>
      </section>

      {/* Seating Order */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Seating Order</h3>
        <p className="mb-2 text-gray-600">
          Before the first play, arrange players in <strong>clockwise seating order</strong> using the{' '}
          <span className="inline-block rounded bg-gray-100 px-1 text-xs font-medium text-gray-700">&larr;</span>{' '}
          <span className="inline-block rounded bg-gray-100 px-1 text-xs font-medium text-gray-700">&rarr;</span>{' '}
          arrows.
        </p>
        <p className="text-gray-600">This matters because:</p>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-gray-600">
          <li>
            The <strong>dealer</strong>{' '}
            <img
              src={`${import.meta.env.BASE_URL}dealer.png`}
              alt="Dealer badge"
              className="inline-block h-4 w-4 align-text-bottom"
            />{' '}
            rotates clockwise each round
          </li>
          <li>The dealer bids last and has a restricted bid (total bids &ne; card count)</li>
          <li>Wrong seating order means the wrong player gets the dealer disadvantage</li>
        </ul>
      </section>

      {/* Rounds & Cards */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Rounds & Cards</h3>
        <p className="mb-2 text-gray-600">
          Cards per round go from max down to 1, then back up to max.
          <br />
          Max cards = floor(52 &divide; players)
        </p>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200">
              <th scope="col" className="py-1 pr-2 font-medium text-gray-700">
                Players
              </th>
              <th scope="col" className="py-1 pr-2 font-medium text-gray-700">
                Max Cards
              </th>
              <th scope="col" className="py-1 font-medium text-gray-700">
                Total Rounds
              </th>
            </tr>
          </thead>
          <tbody className="text-gray-700">
            {PLAYER_COUNTS.map((count) => (
              <tr key={count}>
                <td className="py-0.5 pr-2">{count}</td>
                <td className="py-0.5 pr-2">{getMaxCardsPerPlayer(count)}</td>
                <td className="py-0.5">{getTotalGames(getMaxCardsPerPlayer(count))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function GameplayTab() {
  return (
    <div className="space-y-4">
      {/* Trump Rotation */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Trump Rotation</h3>
        <p className="mb-2 text-gray-600">Trump suit cycles each round:</p>
        <TrumpRotationDiagram />
      </section>

      {/* Bidding Rules */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Bidding Rules</h3>
        <ul className="list-disc space-y-1 pl-4 text-gray-600">
          <li>Predict tricks you'll win (0 to card count)</li>
          <li>
            Dealer{' '}
            <img
              src={`${import.meta.env.BASE_URL}dealer.png`}
              alt="Dealer badge"
              className="inline-block h-4 w-4 align-text-bottom"
            />{' '}
            bids last &mdash; total bids <strong>cannot</strong> equal the card count
          </li>
        </ul>
      </section>

      {/* How to Win a Trick */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Winning a Trick / Hand</h3>
        <p className="mb-2 text-gray-600">
          Each trick is one card played by each player. Highest card of the led suit takes the trick.
        </p>
        <ul className="list-disc space-y-1 pl-4 text-gray-600">
          <li>Play a card of the same suit as the first card led (you must follow suit if you can)</li>
          <li>If no trumps are played, highest card of the led suit wins</li>
          <li>Can't follow suit? Play a trump card &mdash; highest trump wins regardless of other cards</li>
          <li>Winner of the trick leads the next one</li>
        </ul>
      </section>

      {/* Corrections */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Fixing a Mistake</h3>
        <p className="text-gray-600">
          Select any finished play's card in the scoreboard, then <strong>Edit</strong>, to correct its bids or results.
          All totals update.
        </p>
      </section>
    </div>
  );
}

function ScoringTab() {
  return (
    <div className="space-y-4">
      {/* Scoring */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Scoring</h3>
        <p className="mb-2 text-gray-600">
          Meet your exact bid to score; missing your bid (winning more or fewer tricks than predicted) scores 0 for that
          round &mdash; or costs you points in Pro mode.
        </p>
        <p className="mb-2 text-gray-600">
          Choose a mode before the first play, or change it during a game with the <strong>mode button</strong> at the
          top of the screen.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr>
                <td />
                <th scope="colgroup" colSpan={2} className="border-l border-gray-200 py-1 pr-2 pl-2 align-top">
                  <span className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
                    <AppIcon className="h-5 w-5" mode="classic" />
                    Classic
                    <span className="rounded-full bg-blue-100 px-1.5 py-px text-[10px] font-medium text-blue-700 dark:text-blue-300">
                      default
                    </span>
                  </span>
                </th>
                <th scope="colgroup" colSpan={2} className="border-l border-gray-200 py-1 pr-2 pl-2 align-top">
                  <span className="flex items-center gap-1.5 font-semibold text-green-600 dark:text-green-400">
                    <AppIcon className="h-5 w-5" mode="advance" badgeClassName="h-2.5 w-2.5" />
                    Advance
                  </span>
                </th>
                <th scope="colgroup" colSpan={2} className="border-l border-gray-200 py-1 pl-2 align-top">
                  <span className="flex items-center gap-1.5 font-semibold text-purple-600 dark:text-purple-400">
                    <AppIcon className="h-5 w-5" mode="pro" badgeClassName="h-2.5 w-2.5" />
                    Pro
                  </span>
                </th>
              </tr>
              <tr className="border-b border-gray-200">
                <th scope="col" className="py-1 pr-2 font-medium text-gray-700">
                  Situation
                </th>
                <th scope="col" className="border-l border-gray-200 py-1 pr-2 pl-2 font-medium text-gray-700">
                  Points
                </th>
                <th scope="col" className="py-1 pr-2 font-medium text-gray-700">
                  Examples
                </th>
                <th scope="col" className="border-l border-gray-200 py-1 pr-2 pl-2 font-medium text-gray-700">
                  Points
                </th>
                <th scope="col" className="py-1 pr-2 font-medium text-gray-700">
                  Examples
                </th>
                <th scope="col" className="border-l border-gray-200 py-1 pr-2 pl-2 font-medium text-gray-700">
                  Points
                </th>
                <th scope="col" className="py-1 font-medium text-gray-700">
                  Examples
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300 border-b border-gray-300">
              <tr className="bg-green-50">
                <td className="py-1.5 pr-2 text-gray-700">Bid met (bid &gt; 0)</td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">bid &times; 10</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 2 &rarr; <strong>20</strong>
                  <br />
                  Bid 5 &rarr; <strong>50</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">10 + 5 &times; bid</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 2 &rarr; <strong>20</strong>
                  <br />
                  Bid 5 &rarr; <strong>35</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">10 + 5 &times; bid</td>
                <td className="py-1.5 text-gray-700">
                  Bid 2 &rarr; <strong>20</strong>
                  <br />
                  Bid 5 &rarr; <strong>35</strong>
                </td>
              </tr>
              <tr className="bg-green-50">
                <td className="py-1.5 pr-2 text-gray-700">Bid zero (Nil) met</td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">10</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 0, won 0 &rarr; <strong>10</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">10</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 0, won 0 &rarr; <strong>10</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">10</td>
                <td className="py-1.5 text-gray-700">
                  Bid 0, won 0 &rarr; <strong>10</strong>
                </td>
              </tr>
              <tr className="bg-red-50">
                <td className="py-1.5 pr-2 text-gray-700">Bid missed</td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">0</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 3, won 5 &rarr; <strong>0</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">0</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 3, won 5 &rarr; <strong>0</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">&minus;5 per hand off</td>
                <td className="py-1.5 text-gray-700">
                  Bid 3, won 5 &rarr; <strong>&minus;10</strong>
                </td>
              </tr>
              <tr className="bg-red-50">
                <td className="py-1.5 pr-2 text-gray-700">Bid zero (Nil) missed</td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">0</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 0, won 2 &rarr; <strong>0</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">0</td>
                <td className="py-1.5 pr-2 text-gray-700">
                  Bid 0, won 2 &rarr; <strong>0</strong>
                </td>
                <td className="border-l border-gray-200 py-1.5 pr-2 pl-2 text-gray-700">&minus;5 per hand won</td>
                <td className="py-1.5 text-gray-700">
                  Bid 0, won 2 &rarr; <strong>&minus;10</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-gray-500">
          In <strong>Classic</strong>, a single high bid can swing the game &mdash; risky bids are worth chasing.{' '}
          <strong>Advance</strong> evens out the bids, pays for streaks and never charges for a miss.{' '}
          <strong>Pro</strong> also punishes a miss &mdash; the bigger the miss, the bigger the loss.
        </p>
      </section>

      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Bonuses</h3>
        <ul className="list-disc space-y-1 pl-4 text-gray-600">
          <li>
            <strong>Power Play (all modes):</strong> the app picks random plays that count double for everyone, and so
            do losses in Pro: <strong>1</strong> in Classic, <strong>2</strong> in Advance and <strong>3</strong> in
            Pro. You find out just before you bid. It is always a play with a bigger hand, never the last one, and at
            least one comes in the second half of the game.
          </li>
          <li>
            <strong>Streak (Advance and Pro):</strong> your 3rd exact bid in a row adds <strong>10</strong> points, and
            so does every one after it until you miss. An exact zero keeps the streak going, but only bids of 1 or more
            earn the bonus.
          </li>
          <li>
            <strong>Last play (all modes):</strong> its points count double, and so do losses in Pro.
          </li>
          <li>A streak bonus is never doubled. It stays 10.</li>
          <li>
            You can&rsquo;t switch to a mode that would change whether a play that has already started counts double.
          </li>
        </ul>
      </section>

      {/* Scoreboard Reading Guide */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Reading the Scoreboard</h3>
        <ul className="list-disc space-y-1 pl-4 text-gray-600">
          <li>
            Large number = <strong>score</strong> for that round. Hover over it, or tap it on a touch screen, to see how
            it was worked out
          </li>
          <li>
            Small colored badges:{' '}
            <span className="rounded bg-blue-100 px-1 text-xs text-blue-700 dark:text-blue-300">blue</span> = bid,{' '}
            <span className="rounded bg-green-100 px-1 text-xs text-green-700 dark:text-green-400">green</span> = result
          </li>
          <li>
            <span className="rounded bg-green-50 px-1 text-xs">Green cell</span> = bid met,{' '}
            <span className="rounded bg-red-50 px-1 text-xs">red cell</span> = missed
          </li>
          <li>
            <StreakBonusTag bonus={10} className="rounded-full leading-3.5" /> marks a streak bonus, already in the
            score, and <DoublePointsTag reason="last-play" /> marks the last play
          </li>
          <li>
            <PowerPlayBadge className="h-4 w-4 align-text-bottom" /> on the card marks a Power Play
          </li>
          <li>
            Header shows cumulative scores, <span className="text-sm">👑</span> for the leader
          </li>
        </ul>
      </section>

      {/* Winning */}
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Winning</h3>
        <p className="text-gray-600">Highest total score after all rounds wins.</p>
      </section>
    </div>
  );
}

function ShareTab() {
  const appUrl = window.location.href.split('#')[0];
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    generateQrDataUrl(appUrl)
      .then((qr) => {
        if (!cancelled) setQrDataUrl(qr);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appUrl]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(appUrl);
    } catch {
      // Fallback: select text in a temporary input
      const input = document.createElement('input');
      input.value = appUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShare() {
    try {
      await navigator.share({ title: 'Management Score Pad', url: appUrl });
    } catch {
      // User cancelled share or API error — no action needed
    }
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="space-y-4">
      <section>
        <h3 className="mb-1 font-semibold text-gray-900">Share the App</h3>
        <p className="text-gray-600">
          Enjoying the game? Let others scan the QR code to open Management Score Pad on their own device.
        </p>
      </section>

      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      )}

      {!loading && qrDataUrl && (
        <div className="flex justify-center">
          <img src={qrDataUrl} alt="QR code to open Management Score Pad" className="h-56 w-56 rounded-lg" />
        </div>
      )}

      {!loading && !qrDataUrl && (
        <p className="py-4 text-center text-amber-600 dark:text-amber-300">
          Couldn't generate the QR code. Use the link below instead.
        </p>
      )}

      <div className="rounded bg-gray-100 px-2 py-1.5 text-center text-xs break-all text-gray-600">{appUrl}</div>

      <div className="flex gap-3">
        <button
          type="button"
          className="flex-1 rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          onClick={handleCopy}
        >
          {copied ? 'Copied!' : 'Copy Link'}
        </button>
        {canShare && (
          <button
            type="button"
            className="flex-1 rounded bg-gray-200 px-4 py-2 font-medium text-gray-700 hover:bg-gray-300"
            onClick={handleShare}
          >
            Share
          </button>
        )}
      </div>
    </div>
  );
}

export function GameRulesPopup({ onClose }: GameRulesPopupProps) {
  const [activeTab, setActiveTab] = useState<Tab>('Setup');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <Popup labelledBy="game-rules-title" className="max-w-[min(42rem,calc(100vw-40px))]">
      <PopupHeader onClose={onClose}>
        <h2 id="game-rules-title" className="flex items-center gap-1 font-bold text-gray-900">
          Game Rules
          {SUITS.map((s) => (
            <SuitIcon key={s} suit={s} className="h-4 w-4" />
          ))}
        </h2>
      </PopupHeader>

      {/* Tabs */}
      <div className="flex shrink-0 border-b border-gray-200" role="tablist" aria-label="Game rules sections">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'border-b-2 border-red-500 text-red-600 dark:text-red-400'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="min-h-0 overflow-y-auto overscroll-contain p-4 text-sm" role="tabpanel" aria-label={activeTab}>
        {activeTab === 'Setup' && <SetupTab />}
        {activeTab === 'Gameplay' && <GameplayTab />}
        {activeTab === 'Scoring' && <ScoringTab />}
        {activeTab === 'Share' && <ShareTab />}
      </div>
    </Popup>
  );
}
