import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router';

import { useAppContext } from '../../context/AppContext.tsx';
import { getTrumpForGame } from '../../lib/gameLogic.ts';
import { vibrateOnSuccess } from '../../lib/haptics.ts';
import { getDoubleReason } from '../../lib/scoreCalculation.ts';
import { keepScreenAwake } from '../../lib/wakeLock.ts';
import { SuitIcon } from '../shared/Icons.tsx';
import { Popup, PopupBody, PopupFooter, PopupHeader } from '../shared/Popup.tsx';
import DealerIndicator from './DealerIndicator.tsx';
import EditRoundPopup from './EditRoundPopup.tsx';
import GameCompletePopup from './GameCompletePopup.tsx';
import NextGameButton from './NextGameButton.tsx';
import PlayFormPopup from './PlayFormPopup.tsx';
import RoundDetailsPopup from './RoundDetailsPopup.tsx';
import Scoreboard from './Scoreboard.tsx';

type OpenPopup = 'none' | 'bid' | 'results' | 'complete' | 'details' | 'undo' | 'round-details' | 'edit-round';

export default function GamePage() {
  const { state, dispatch } = useAppContext();
  const [popup, setPopup] = useState<OpenPopup>('none');
  const [selectedRoundIndex, setSelectedRoundIndex] = useState(-1);

  const completedRounds = state.rounds.filter((r) => r.phase === 'completed');
  const hasCompletedRounds = completedRounds.length > 0;
  const lastCompletedRound = completedRounds[completedRounds.length - 1];

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Escape closes any open popup
      if (e.key === 'Escape' && popup !== 'none') {
        setPopup('none');
        return;
      }
      // Shift+D for Delete Last Play
      if (e.key === 'D' && e.shiftKey && !e.metaKey && !e.ctrlKey && popup === 'none') {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        if (hasCompletedRounds) {
          e.preventDefault();
          setPopup('undo');
        }
        return;
      }
      // N key opens next play / enter results when no popup is open
      if (e.key === 'n' && popup === 'none' && !e.metaKey && !e.ctrlKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        e.preventDefault();
        // Determine what action the button would trigger
        const currentRd = state.currentRoundIndex >= 0 ? state.rounds[state.currentRoundIndex] : undefined;
        const completed = state.rounds.filter((r) => r.phase === 'completed').length;
        if (!currentRd) {
          setPopup('bid');
        } else if (currentRd.phase === 'in_progress') {
          setPopup('results');
        } else if (completed >= state.totalGames) {
          setPopup('complete');
        } else {
          setPopup('bid');
        }
      }
      // P key opens play details when no popup is open and current round is in progress
      if (e.key === 'p' && popup === 'none' && !e.metaKey && !e.ctrlKey) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
        const currentRd = state.currentRoundIndex >= 0 ? state.rounds[state.currentRoundIndex] : undefined;
        if (currentRd?.phase === 'in_progress') {
          e.preventDefault();
          setPopup('details');
        }
      }
    },
    [popup, state.currentRoundIndex, state.rounds, state.totalGames, hasCompletedRounds],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const isGameRunning = state.gamePhase === 'playing' && completedRounds.length < state.totalGames;
  useEffect(() => (isGameRunning ? keepScreenAwake() : undefined), [isGameRunning]);

  if (state.gamePhase !== 'playing' || state.players.length === 0) {
    return <Navigate to="/" replace />;
  }

  const { players, rounds, currentRoundIndex, cardSequence, totalGames } = state;
  const currentRound = currentRoundIndex >= 0 ? rounds[currentRoundIndex] : undefined;
  const completedCount = rounds.filter((r) => r.phase === 'completed').length;

  const nextGameIndex = currentRoundIndex + 1;
  const nextCardCount = cardSequence[nextGameIndex] ?? 0;
  const nextTrump = getTrumpForGame(nextGameIndex);
  const dealerId = players[nextGameIndex % players.length].id;
  const activeGameIndex = currentRound?.phase === 'in_progress' ? currentRoundIndex : nextGameIndex;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <Scoreboard
        players={players}
        rounds={rounds}
        onInProgressPlayClick={() => setPopup('details')}
        onCompletedPlayClick={(index) => {
          setSelectedRoundIndex(index);
          setPopup('round-details');
        }}
        onUndoLastRound={() => setPopup('undo')}
      />

      <div className="bg-surface border-t border-gray-200 p-4">
        <DealerIndicator
          players={players}
          currentRound={currentRound}
          currentRoundIndex={currentRoundIndex}
          nextGameIndex={nextGameIndex}
          completedCount={completedCount}
          totalGames={totalGames}
          doubleReason={getDoubleReason(activeGameIndex, state)}
        />
        <NextGameButton
          currentRound={currentRound}
          totalGames={totalGames}
          roundsPlayed={completedCount}
          onStartFirstGame={() => setPopup('bid')}
          onEnterResults={() => setPopup('results')}
          onNextGame={() => setPopup('bid')}
          onGameComplete={() => setPopup('complete')}
        />
      </div>

      {popup === 'bid' && (
        <PlayFormPopup
          mode="bid"
          players={players}
          doubleReason={getDoubleReason(nextGameIndex, state)}
          cardCount={nextCardCount}
          trump={nextTrump}
          gameNumber={nextGameIndex + 1}
          dealerId={dealerId}
          onSubmit={(data) => {
            dispatch({ type: 'START_ROUND', bids: data.bids, dealerId: data.dealerId });
            setPopup('none');
          }}
          onClose={() => setPopup('none')}
        />
      )}

      {popup === 'results' && currentRound && (
        <PlayFormPopup
          mode="result"
          players={players}
          doubleReason={getDoubleReason(currentRoundIndex, state)}
          round={currentRound}
          onSubmit={(results) => {
            dispatch({ type: 'COMPLETE_ROUND', results });
            vibrateOnSuccess();
            setPopup('none');
          }}
          onClose={() => setPopup('none')}
        />
      )}

      {popup === 'details' && currentRound && (
        <PlayFormPopup
          mode="details"
          players={players}
          doubleReason={getDoubleReason(currentRoundIndex, state)}
          round={currentRound}
          onClose={() => setPopup('none')}
          onEditBids={(bids) => {
            dispatch({ type: 'UPDATE_BIDS', bids });
            setPopup('none');
          }}
        />
      )}

      {popup === 'complete' && (
        <GameCompletePopup
          players={players}
          rounds={rounds}
          onClose={() => setPopup('none')}
          onNewGame={() => dispatch({ type: 'RESET_GAME' })}
          onRematch={() => {
            dispatch({ type: 'START_GAME' });
            setPopup('none');
          }}
        />
      )}

      {popup === 'undo' && (
        <Popup labelledBy="undo-round-title" className="max-w-[min(24rem,calc(100vw-40px))]">
          <PopupHeader onClose={() => setPopup('none')}>
            <h2 id="undo-round-title" className="font-bold text-gray-900">
              Delete Last Play?
            </h2>
          </PopupHeader>
          <PopupBody>
            <p className="text-sm text-gray-600">
              Delete Play {lastCompletedRound?.gameNumber} ({lastCompletedRound?.cardCount} cards,{' '}
              <SuitIcon suit={lastCompletedRound?.trump ?? 'spades'} className="mb-0.5 inline h-3.5 w-3.5" /> trump) and
              its scores. You can replay this round afterwards.
            </p>
          </PopupBody>
          <PopupFooter className="flex gap-3">
            <button
              type="button"
              className="flex-1 rounded bg-red-500 px-4 py-2 font-medium text-white hover:bg-red-600"
              onClick={() => {
                dispatch({ type: 'UNDO_LAST_ROUND' });
                setPopup('none');
              }}
            >
              Yes, Delete
            </button>
            <button
              type="button"
              className="flex-1 rounded bg-gray-200 px-4 py-2 font-medium text-gray-700 hover:bg-gray-300"
              onClick={() => setPopup('none')}
            >
              Cancel
            </button>
          </PopupFooter>
        </Popup>
      )}

      {popup === 'round-details' && selectedRoundIndex >= 0 && rounds[selectedRoundIndex] && (
        <RoundDetailsPopup
          round={rounds[selectedRoundIndex]}
          rounds={rounds}
          players={players}
          doubleReason={getDoubleReason(selectedRoundIndex, state)}
          onClose={() => setPopup('none')}
          onEdit={() => setPopup('edit-round')}
          onDelete={rounds[selectedRoundIndex] === lastCompletedRound ? () => setPopup('undo') : undefined}
        />
      )}

      {popup === 'edit-round' && rounds[selectedRoundIndex] && (
        <EditRoundPopup
          round={rounds[selectedRoundIndex]}
          players={players}
          doubleReason={getDoubleReason(selectedRoundIndex, state)}
          onSave={(plays) => {
            dispatch({ type: 'EDIT_ROUND', roundIndex: selectedRoundIndex, plays });
            setPopup('none');
          }}
          onClose={() => setPopup('none')}
        />
      )}
    </div>
  );
}
