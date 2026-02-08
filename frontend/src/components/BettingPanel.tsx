'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  BettingStatus, 
  UserBettingInfo, 
  fetchBettingStatus, 
  fetchUserBetting,
  startBettingRound,
  placeBet,
  resetUserBalance
} from '@/lib/api';

const USER_ID = 'default-user'; // For MVP, single user
const USER_NAME = 'Player';

const CULT_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  hodl: { bg: 'bg-amber-500/20', border: 'border-amber-500', text: 'text-amber-400' },
  profits: { bg: 'bg-green-500/20', border: 'border-green-500', text: 'text-green-400' },
  meme: { bg: 'bg-purple-500/20', border: 'border-purple-500', text: 'text-purple-400' }
};

const CULT_NAMES: Record<string, string> = {
  hodl: 'Church of HODL',
  profits: 'Quick Profits',
  meme: 'Meme Enlightenment'
};

interface BettingPanelProps {
  onUpdate?: () => void;
}

export default function BettingPanel({ onUpdate }: BettingPanelProps) {
  const [status, setStatus] = useState<BettingStatus | null>(null);
  const [user, setUser] = useState<UserBettingInfo | null>(null);
  const [selectedCult, setSelectedCult] = useState<string | null>(null);
  const [betAmount, setBetAmount] = useState<number>(10);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [newStatus, newUser] = await Promise.all([
        fetchBettingStatus(),
        fetchUserBetting(USER_ID)
      ]);
      setStatus(newStatus);
      setUser(newUser);
    } catch (err) {
      console.error('Failed to fetch betting status:', err);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleStartRound = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const result = await startBettingRound();
      setMessage(result.message || 'Betting round started!');
      refresh();
      onUpdate?.();
    } catch (err) {
      setMessage('Failed to start round');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceBet = async () => {
    if (!selectedCult || betAmount <= 0) return;
    
    setLoading(true);
    setMessage(null);
    try {
      const result = await placeBet(USER_ID, USER_NAME, selectedCult, betAmount);
      if (result.error) {
        setMessage(result.error);
      } else {
        setMessage(`Bet placed: ${betAmount} MONAD on ${CULT_NAMES[selectedCult]}`);
        setSelectedCult(null);
        setBetAmount(10);
        refresh();
        onUpdate?.();
      }
    } catch (err) {
      setMessage('Failed to place bet');
    } finally {
      setLoading(false);
    }
  };

  const handleResetBalance = async () => {
    setLoading(true);
    try {
      await resetUserBalance(USER_ID);
      setMessage('Balance reset to 100 MONAD');
      refresh();
    } catch (err) {
      setMessage('Failed to reset balance');
    } finally {
      setLoading(false);
    }
  };

  if (!status || !user) {
    return (
      <div className="bg-gray-900 rounded-lg p-4">
        <div className="text-gray-400">Loading betting...</div>
      </div>
    );
  }

  const hasActiveBets = user.activeBets.length > 0;
  const lastRound = status.roundHistory[status.roundHistory.length - 1];

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Betting</h2>
        <div className="flex items-center gap-2">
          <span className="text-gray-400 text-sm">Balance:</span>
          <span className="text-white font-bold">{user.balance} MONAD</span>
          <button
            onClick={handleResetBalance}
            className="text-xs text-gray-500 hover:text-gray-300"
            title="Reset balance to 100"
          >
            (reset)
          </button>
        </div>
      </div>

      {/* Message display */}
      {message && (
        <div className={`text-sm p-2 rounded ${message.includes('Failed') || message.includes('Insufficient') ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          {message}
        </div>
      )}

      {/* No active round */}
      {!status.hasActiveRound && (
        <div className="space-y-3">
          <p className="text-gray-400 text-sm">
            No active betting round. Start one to bet on which cult will have the most followers after 10 turns.
          </p>
          
          {/* Show last round results */}
          {lastRound && lastRound.status === 'resolved' && (
            <div className="bg-gray-800 rounded p-3">
              <div className="text-sm text-gray-400 mb-1">Last Round Result:</div>
              <div className={`font-bold ${CULT_COLORS[lastRound.winner || 'hodl'].text}`}>
                {CULT_NAMES[lastRound.winner || 'hodl']} won!
              </div>
              {lastRound.payouts.length > 0 && (
                <div className="text-xs text-gray-500 mt-1">
                  {lastRound.payouts.map((p, i) => (
                    <div key={i}>{p.odinnName} won {p.profit} MONAD profit</div>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleStartRound}
            disabled={loading}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium disabled:opacity-50"
          >
            {loading ? 'Starting...' : 'Start Betting Round'}
          </button>
        </div>
      )}

      {/* Active round */}
      {status.hasActiveRound && status.currentRound && (
        <div className="space-y-4">
          {/* Round info */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">
              Resolves in <span className="text-white font-bold">{status.turnsRemaining}</span> turns
            </span>
            <span className="text-gray-400">
              Pool: <span className="text-white font-bold">{status.currentRound.totalPool}</span> MONAD
            </span>
          </div>

          {/* Cult betting options */}
          <div className="grid grid-cols-3 gap-2">
            {(['hodl', 'profits', 'meme'] as const).map(cultId => {
              const colors = CULT_COLORS[cultId];
              const pool = status.currentRound!.pool[cultId];
              const odds = status.cultOdds[cultId];
              const isSelected = selectedCult === cultId;
              const hasBet = user.activeBets.some(b => b.cultId === cultId);

              return (
                <button
                  key={cultId}
                  onClick={() => !hasBet && setSelectedCult(isSelected ? null : cultId)}
                  disabled={hasBet}
                  className={`p-3 rounded border-2 transition-all ${
                    isSelected 
                      ? `${colors.bg} ${colors.border}` 
                      : hasBet
                        ? 'bg-gray-800 border-gray-700 opacity-50'
                        : 'bg-gray-800 border-gray-700 hover:border-gray-500'
                  }`}
                >
                  <div className={`text-sm font-medium ${colors.text}`}>
                    {CULT_NAMES[cultId].split(' ')[0]}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    Pool: {pool}
                  </div>
                  <div className="text-xs text-gray-500">
                    {odds > 0 ? `${odds}x` : '-'}
                  </div>
                  {hasBet && (
                    <div className="text-xs text-green-400 mt-1">
                      Bet placed
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bet amount input */}
          {selectedCult && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max={user.balance}
                  value={betAmount}
                  onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
                  className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
                />
                <button
                  onClick={() => setBetAmount(Math.floor(user.balance / 2))}
                  className="px-2 py-2 bg-gray-700 rounded text-xs text-gray-300"
                >
                  50%
                </button>
                <button
                  onClick={() => setBetAmount(user.balance)}
                  className="px-2 py-2 bg-gray-700 rounded text-xs text-gray-300"
                >
                  MAX
                </button>
              </div>
              
              <button
                onClick={handlePlaceBet}
                disabled={loading || betAmount <= 0 || betAmount > user.balance}
                className={`w-full py-2 rounded font-medium disabled:opacity-50 ${CULT_COLORS[selectedCult].bg} ${CULT_COLORS[selectedCult].text} border ${CULT_COLORS[selectedCult].border}`}
              >
                {loading ? 'Placing...' : `Bet ${betAmount} on ${CULT_NAMES[selectedCult]}`}
              </button>
            </div>
          )}

          {/* Active bets */}
          {hasActiveBets && (
            <div className="border-t border-gray-800 pt-3">
              <div className="text-sm text-gray-400 mb-2">Your Active Bets:</div>
              {user.activeBets.map((bet, i) => (
                <div 
                  key={i} 
                  className={`flex items-center justify-between text-sm p-2 rounded ${CULT_COLORS[bet.cultId].bg}`}
                >
                  <span className={CULT_COLORS[bet.cultId].text}>
                    {CULT_NAMES[bet.cultId]}
                  </span>
                  <span className="text-white font-medium">{bet.amount} MONAD</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="border-t border-gray-800 pt-3 flex justify-between text-xs text-gray-500">
        <span>Won: {user.totalWon} MONAD</span>
        <span>Lost: {user.totalLost} MONAD</span>
      </div>
    </div>
  );
}
