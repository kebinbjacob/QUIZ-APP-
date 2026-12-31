import { motion } from 'framer-motion';
import { Award, Crown, Flame, Medal } from 'lucide-react';
import type { ParticipantRecord } from '../types/database';
import { cn } from '../lib/utils';

interface LeaderboardPodiumProps {
  participants: ParticipantRecord[];
  limit?: number;
  compact?: boolean;
}

export function LeaderboardPodium({
  participants,
  limit = 5,
  compact = false,
}: LeaderboardPodiumProps) {
  const sorted = [...participants]
    .sort((a, b) => b.score - a.score || a.joined_at.localeCompare(b.joined_at))
    .slice(0, limit);

  if (sorted.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
        No scores recorded yet. Start a quiz round to build the leaderboard!
      </div>
    );
  }

  const topThree = sorted.slice(0, 3);
  const rest = sorted.slice(3);

  // Order podium visually: 2nd | 1st | 3rd when at least 2 players exist
  const podiumDisplay =
    topThree.length === 3
      ? [
          { player: topThree[1], rank: 2, height: 'h-32 sm:h-40', badge: 'bg-slate-300 text-slate-900' },
          { player: topThree[0], rank: 1, height: 'h-44 sm:h-52', badge: 'bg-amber-400 text-slate-950' },
          { player: topThree[2], rank: 3, height: 'h-24 sm:h-32', badge: 'bg-amber-700 text-amber-50' },
        ]
      : topThree.map((player, idx) => ({
          player,
          rank: idx + 1,
          height: idx === 0 ? 'h-40' : 'h-28',
          badge: idx === 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-300 text-slate-900',
        }));

  return (
    <div className="space-y-6">
      <div
        className={cn(
          'grid items-end gap-3 sm:gap-5 pt-4',
          podiumDisplay.length === 3
            ? 'grid-cols-3'
            : podiumDisplay.length === 2
              ? 'grid-cols-2 max-w-xl mx-auto'
              : 'grid-cols-1 max-w-xs mx-auto'
        )}
      >
        {podiumDisplay.map(({ player, rank, height, badge }) => (
          <motion.div
            key={player.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: rank * 0.12, type: 'spring', stiffness: 220, damping: 20 }}
            className="flex flex-col items-center text-center"
          >
            <div className="mb-2 flex flex-col items-center">
              {rank === 1 ? (
                <Crown className="h-8 w-8 text-amber-400 mb-1 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]" />
              ) : rank === 2 ? (
                <Medal className="h-6 w-6 text-slate-300 mb-1" />
              ) : (
                <Award className="h-6 w-6 text-amber-600 mb-1" />
              )}
              <p className="font-bold text-slate-50 text-base sm:text-xl line-clamp-1 px-1">
                {player.name}
              </p>
              {player.team && (
                <span className="text-xs text-slate-400 font-medium">{player.team}</span>
              )}
            </div>

            <div
              className={cn(
                'w-full rounded-t-2xl border border-b-0 flex flex-col items-center justify-between p-3 sm:p-4 shadow-xl',
                height,
                rank === 1
                  ? 'bg-gradient-to-b from-amber-500/30 to-slate-900/90 border-amber-400/50'
                  : rank === 2
                    ? 'bg-gradient-to-b from-slate-400/20 to-slate-900/90 border-slate-400/40'
                    : 'bg-gradient-to-b from-amber-700/25 to-slate-900/90 border-amber-700/40'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold',
                  badge
                )}
              >
                #{rank}
              </span>
              <div>
                <div className="text-xl sm:text-3xl font-extrabold tabular-nums text-white">
                  {player.score.toLocaleString()}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">pts</div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {rest.length > 0 && !compact && (
        <div className="space-y-2">
          {rest.map((player, index) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 + index * 0.05 }}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/75 px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm font-bold text-slate-300 tabular-nums">
                  #{index + 4}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-100 truncate">{player.name}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {player.team || 'General Congregation'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {player.streak >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                    <Flame className="h-3.5 w-3.5" />
                    {player.streak}x
                  </span>
                )}
                <span className="text-lg font-bold tabular-nums text-emerald-400">
                  {player.score.toLocaleString()}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
