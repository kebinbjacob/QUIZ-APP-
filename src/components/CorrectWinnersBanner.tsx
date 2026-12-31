import { motion } from 'framer-motion';
import { CheckCircle2, Sparkles, Trophy, Zap } from 'lucide-react';
import type { ParticipantRecord, ResponseRecord } from '../types/database';

interface CorrectWinnersBannerProps {
  responses: ResponseRecord[];
  participants: ParticipantRecord[];
  large?: boolean;
}

export function CorrectWinnersBanner({
  responses,
  participants,
  large = false,
}: CorrectWinnersBannerProps) {
  const participantMap = new Map(participants.map((p) => [p.id, p]));

  const winners = responses
    .filter((r) => r.is_correct === true)
    .sort((a, b) => b.points_awarded - a.points_awarded || a.response_ms - b.response_ms)
    .map((r) => ({
      response: r,
      participant: participantMap.get(r.participant_id),
    }))
    .filter((item): item is { response: ResponseRecord; participant: ParticipantRecord } =>
      Boolean(item.participant)
    );

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/60 via-slate-900/90 to-slate-900 p-4 sm:p-6 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h3 className={large ? 'text-xl sm:text-2xl font-extrabold text-white' : 'text-lg font-bold text-white'}>
              Correct Answer Winners
            </h3>
            <p className="text-xs sm:text-sm text-emerald-300/90">
              Every participant who answered right this round
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3.5 py-1 text-sm font-bold text-emerald-300 tabular-nums">
          <Sparkles className="h-4 w-4" />
          {winners.length} {winners.length === 1 ? 'Winner' : 'Winners'}
        </span>
      </div>

      {winners.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 py-6 px-4 text-center text-slate-400">
          No correct answers recorded for this question. Ready for the next one!
        </div>
      ) : (
        <div
          className={`grid gap-2.5 max-h-80 overflow-y-auto pr-1 ${
            large
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {winners.map(({ response, participant }, idx) => (
            <motion.div
              key={response.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(idx * 0.03, 0.45) }}
              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-slate-900/90 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                <div className="min-w-0">
                  <p className="font-bold text-slate-50 truncate">
                    {participant.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {participant.team || 'Congregation'} • {(response.response_ms / 1000).toFixed(1)}s
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-300 tabular-nums shrink-0">
                <Zap className="h-3.5 w-3.5" />+{response.points_awarded}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
