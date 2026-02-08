'use client';

import { LogEntry } from '@/lib/api';

interface ActionFeedProps {
  logs: LogEntry[];
}

export default function ActionFeed({ logs }: ActionFeedProps) {
  const reversedLogs = [...logs].reverse();

  return (
    <div className="bg-gray-900 rounded-lg p-4 h-full overflow-hidden flex flex-col">
      <h2 className="text-lg font-bold text-white mb-3">Activity Feed</h2>
      
      <div className="overflow-y-auto flex-1 space-y-2 pr-1">
        {reversedLogs.length === 0 ? (
          <p className="text-gray-500 text-sm">No activity yet...</p>
        ) : (
          reversedLogs.map((log, i) => (
            <LogRow key={`${log.turn}-${i}`} log={log} />
          ))
        )}
      </div>
    </div>
  );
}

function LogRow({ log }: { log: LogEntry }) {
  const getIcon = (message: string) => {
    if (message.includes('joined')) return '➕';
    if (message.includes('left')) return '➖';
    if (message.includes('tithed')) return '💰';
    if (message.includes('pitched')) return '📢';
    if (message.includes('proclaimed')) return '📜';
    if (message.includes('initialized')) return '🎮';
    return '•';
  };

  const getColor = (message: string) => {
    if (message.includes('joined')) return 'text-green-400';
    if (message.includes('left')) return 'text-red-400';
    if (message.includes('tithed')) return 'text-yellow-400';
    if (message.includes('pitched')) return 'text-blue-400';
    if (message.includes('proclaimed')) return 'text-purple-400';
    return 'text-gray-400';
  };

  return (
    <div className="flex gap-2 text-sm">
      <span className="text-gray-600 flex-shrink-0">T{log.turn}</span>
      <span>{getIcon(log.message)}</span>
      <span className={getColor(log.message)}>{log.message}</span>
    </div>
  );
}
