'use client';

import { Agent } from '@/lib/api';

const PERSONALITY_COLORS: Record<string, string> = {
  greedy: 'text-green-400',
  'risk-averse': 'text-blue-400',
  impulsive: 'text-red-400',
  logical: 'text-cyan-400',
  anxious: 'text-yellow-400'
};

const CULT_BADGES: Record<string, { bg: string; text: string }> = {
  hodl: { bg: 'bg-amber-500/20', text: 'text-amber-400' },
  profits: { bg: 'bg-green-500/20', text: 'text-green-400' },
  meme: { bg: 'bg-purple-500/20', text: 'text-purple-400' }
};

interface AgentListProps {
  agents: Agent[];
}

export default function AgentList({ agents }: AgentListProps) {
  const prophets = agents.filter(a => a.isProphet);
  const followers = agents.filter(a => !a.isProphet);

  return (
    <div className="bg-gray-900 rounded-lg p-4 h-full overflow-hidden flex flex-col">
      <h2 className="text-lg font-bold text-white mb-3">Agents ({agents.length})</h2>
      
      <div className="overflow-y-auto flex-1 space-y-1 pr-1">
        {/* Prophets Section */}
        <div className="text-xs text-gray-500 uppercase tracking-wide mb-2">Prophets</div>
        {prophets.map(agent => (
          <AgentRow key={agent.id} agent={agent} />
        ))}
        
        {/* Followers Section */}
        <div className="text-xs text-gray-500 uppercase tracking-wide mt-4 mb-2">Followers</div>
        {followers.map(agent => (
          <AgentRow key={agent.id} agent={agent} />
        ))}
      </div>
    </div>
  );
}

function AgentRow({ agent }: { agent: Agent }) {
  const personalityColor = PERSONALITY_COLORS[agent.personality] || 'text-gray-400';
  const cultBadge = agent.cultId ? CULT_BADGES[agent.cultId] : null;

  return (
    <div className="flex items-center justify-between bg-gray-800/50 rounded px-3 py-2 hover:bg-gray-800 transition-colors">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-white font-medium truncate">
          {agent.isProphet && '👑 '}{agent.name}
        </span>
        <span className={`text-xs ${personalityColor}`}>
          {agent.personality}
        </span>
      </div>
      
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-sm text-gray-400">{agent.balance} M</span>
        {cultBadge ? (
          <span className={`text-xs px-2 py-0.5 rounded ${cultBadge.bg} ${cultBadge.text}`}>
            {agent.cultId}
          </span>
        ) : (
          <span className="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-400">
            none
          </span>
        )}
      </div>
    </div>
  );
}
