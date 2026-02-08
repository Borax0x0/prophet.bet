'use client';

import { HealthStatus } from '@/lib/api';
import { startGame, stopGame, runTick, resetGame, toggleTurbo } from '@/lib/api';
import { useState } from 'react';

interface GameControlsProps {
  health: HealthStatus | null;
  onAction: () => void;
}

export default function GameControls({ health, onAction }: GameControlsProps) {
  const [loading, setLoading] = useState(false);

  const handleAction = async (action: () => Promise<unknown>) => {
    setLoading(true);
    try {
      await action();
      onAction();
    } catch (err) {
      console.error('Action failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="flex flex-wrap items-center gap-4">
        {/* Status indicators */}
        <div className="flex items-center gap-3">
          <StatusBadge 
            label="Server" 
            active={health?.status === 'ok'} 
          />
          <StatusBadge 
            label="Ollama" 
            active={health?.ollama ?? false} 
          />
          <StatusBadge 
            label="Game" 
            active={health?.gameRunning ?? false}
            activeColor="bg-green-500"
            inactiveColor="bg-gray-600"
          />
          {health?.turboMode && (
            <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">
              TURBO
            </span>
          )}
        </div>

        {/* Turn counter */}
        <div className="text-white">
          <span className="text-gray-400">Turn:</span>{' '}
          <span className="font-bold text-xl">{health?.turn ?? 0}</span>
        </div>

        {/* Control buttons */}
        <div className="flex gap-2 ml-auto">
          {health?.gameRunning ? (
            <Button 
              onClick={() => handleAction(stopGame)} 
              disabled={loading}
              variant="danger"
            >
              Stop
            </Button>
          ) : (
            <Button 
              onClick={() => handleAction(() => startGame(30000))} 
              disabled={loading || !health?.ollama}
              variant="primary"
            >
              Start (30s)
            </Button>
          )}
          
          <Button 
            onClick={() => handleAction(runTick)} 
            disabled={loading || health?.gameRunning}
            variant="secondary"
          >
            Run Turn
          </Button>
          
          <Button 
            onClick={() => handleAction(() => toggleTurbo())} 
            disabled={loading}
            variant={health?.turboMode ? 'warning' : 'secondary'}
          >
            {health?.turboMode ? 'Turbo ON' : 'Turbo OFF'}
          </Button>
          
          <Button 
            onClick={() => handleAction(resetGame)} 
            disabled={loading}
            variant="danger"
          >
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ 
  label, 
  active, 
  activeColor = 'bg-green-500',
  inactiveColor = 'bg-red-500'
}: { 
  label: string; 
  active: boolean;
  activeColor?: string;
  inactiveColor?: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-2 h-2 rounded-full ${active ? activeColor : inactiveColor}`} />
      <span className="text-sm text-gray-400">{label}</span>
    </div>
  );
}

function Button({ 
  children, 
  onClick, 
  disabled, 
  variant = 'secondary' 
}: { 
  children: React.ReactNode; 
  onClick: () => void; 
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'warning';
}) {
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-700 hover:bg-gray-600 text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
    warning: 'bg-yellow-600 hover:bg-yellow-700 text-black'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]}`}
    >
      {children}
    </button>
  );
}
