'use client';

import { Cult } from '@/lib/api';

const CULT_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  hodl: { bg: 'bg-amber-900/30', border: 'border-amber-500', text: 'text-amber-400' },
  profits: { bg: 'bg-green-900/30', border: 'border-green-500', text: 'text-green-400' },
  meme: { bg: 'bg-purple-900/30', border: 'border-purple-500', text: 'text-purple-400' }
};

interface CultCardProps {
  cult: Cult;
}

export default function CultCard({ cult }: CultCardProps) {
  const colors = CULT_COLORS[cult.id] || CULT_COLORS.hodl;
  const latestScripture = cult.scripture?.[cult.scripture.length - 1];

  return (
    <div className={`${colors.bg} ${colors.border} border-2 rounded-lg p-4 flex flex-col h-full`}>
      <h2 className={`${colors.text} text-xl font-bold mb-1`}>{cult.name}</h2>
      <p className="text-gray-400 text-sm italic mb-4">&quot;{cult.ideology}&quot;</p>
      
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-black/30 rounded p-2 text-center">
          <div className="text-2xl font-bold text-white">{cult.followerCount || cult.followers?.length || 0}</div>
          <div className="text-xs text-gray-400">Followers</div>
        </div>
        <div className="bg-black/30 rounded p-2 text-center">
          <div className="text-2xl font-bold text-white">{cult.totalMoney}</div>
          <div className="text-xs text-gray-400">MONAD</div>
        </div>
      </div>

      {latestScripture && (
        <div className="mt-auto">
          <div className="text-xs text-gray-500 mb-1">Latest Scripture:</div>
          <p className="text-sm text-gray-300 italic line-clamp-3">
            {latestScripture.text}
          </p>
          <p className="text-xs text-gray-500 mt-1">— {latestScripture.author}</p>
        </div>
      )}
    </div>
  );
}
