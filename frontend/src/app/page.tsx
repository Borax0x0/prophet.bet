'use client';

import { useGameState } from '@/hooks/useGameState';
import CultCard from '@/components/CultCard';
import AgentList from '@/components/AgentList';
import ActionFeed from '@/components/ActionFeed';
import GameControls from '@/components/GameControls';
import BettingPanel from '@/components/BettingPanel';

export default function Home() {
  const { state, health, loading, error, refresh } = useGameState(3000);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-white text-xl">Loading Prophet.bet...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">{error}</div>
          <p className="text-gray-400 mb-4">Make sure the backend is running:</p>
          <code className="bg-gray-800 px-4 py-2 rounded text-green-400">
            cd backend && npm start
          </code>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 p-4">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">
          Prophet.bet
        </h1>
        <p className="text-gray-400">
          Web3 Agent Cult Simulator - Watch AI cults compete for followers, bet on outcomes
        </p>
      </header>

      {/* Game Controls */}
      <div className="mb-6">
        <GameControls health={health} onAction={refresh} />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-4">
        {/* Left side: Cults + Betting */}
        <div className="col-span-12 lg:col-span-6 space-y-4">
          {/* Cults - 3 columns */}
          <div className="grid grid-cols-3 gap-4">
            {state?.cults.map(cult => (
              <CultCard key={cult.id} cult={cult} />
            ))}
          </div>
          
          {/* Betting Panel */}
          <BettingPanel onUpdate={refresh} />
        </div>

        {/* Agents List */}
        <div className="col-span-12 lg:col-span-3 h-[calc(100vh-220px)]">
          <AgentList agents={state?.agents || []} />
        </div>

        {/* Activity Feed */}
        <div className="col-span-12 lg:col-span-3 h-[calc(100vh-220px)]">
          <ActionFeed logs={state?.logs || []} />
        </div>
      </div>
    </div>
  );
}
