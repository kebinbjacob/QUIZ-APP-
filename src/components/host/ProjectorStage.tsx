import { useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Gift,
  Heart,
  Sparkles,
  Trophy,
  Users,
  Vote,
} from 'lucide-react';
import type {
  EventRecord,
  ParticipantRecord,
  QuestionRecord,
  ResponseRecord,
  SubmissionRecord,
} from '../../types/database';
import { cn, OPTION_LETTERS, OPTION_THEMES } from '../../lib/utils';
import { formatBilingualOption, formatBilingualPrompt } from '../../lib/bilingualBibleQuiz';
import { useCountdown } from '../../hooks/useCountdown';
import { CountdownTimer } from '../CountdownTimer';
import { CorrectWinnersBanner } from '../CorrectWinnersBanner';
import { LeaderboardPodium } from '../LeaderboardPodium';
import { Footer } from '../Footer';

interface ProjectorStageProps {
  event: EventRecord;
  participants: ParticipantRecord[];
  currentQuestion: QuestionRecord | null;
  activeResponses: ResponseRecord[];
  submissions: SubmissionRecord[];
  onTimerExpire?: () => void;
  fullscreen?: boolean;
}

export function ProjectorStage({
  event,
  participants,
  currentQuestion,
  activeResponses,
  submissions,
  onTimerExpire,
  fullscreen = false,
}: ProjectorStageProps) {
  const joinUrl = `${window.location.origin}/join/${event.code}`;

  const isQuiz = event.current_mode === 'quiz';
  const isPoll = event.current_mode === 'poll';
  const isRevealed = event.round_state === 'revealed';

  const { secondsLeft, progress } = useCountdown({
    startedAt: event.round_started_at,
    durationSec: currentQuestion?.timer_sec || 20,
    isActive: (isQuiz || isPoll) && event.round_state === 'active',
    onExpire: onTimerExpire,
  });

  useEffect(() => {
    if (event.current_mode === 'results' && participants.length > 0) {
      confetti({ particleCount: 110, spread: 90, origin: { y: 0.6 } });
    }
  }, [event.current_mode, participants.length]);

  const wallPosts = submissions.filter(
    (s) => s.type === 'gratitude' || s.type === 'prayer'
  );
  const blessings = submissions.filter((s) => s.type === 'blessing');

  return (
    <div
      className={cn(
        'w-full text-slate-100',
        fullscreen
          ? 'min-h-screen bg-gradient-to-br from-[#090e1a] via-[#0f172a] to-[#131f3a] p-6 sm:p-10 flex flex-col justify-between'
          : 'rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0b1222] via-[#0f172a] to-[#131e38] p-5 sm:p-8 shadow-2xl'
      )}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              {event.current_mode.toUpperCase()} MODE
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white">{event.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 px-4 py-2 text-center">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Room Code
            </span>
            <span className="text-xl font-black tracking-[0.2em] text-amber-300">
              {event.code}
            </span>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 flex items-center gap-2.5">
            <Users className="h-5 w-5 text-emerald-400" />
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-emerald-300/80">
                Joined
              </span>
              <span className="text-xl font-extrabold text-white tabular-nums">
                {participants.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Stage Body */}
      <div className="py-6 flex-1 flex flex-col justify-center">
        {/* LOBBY MODE */}
        {event.current_mode === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-3xl border border-amber-400/30 bg-slate-900/80 p-6 sm:p-8 text-center space-y-5 shadow-xl">
              <div className="rounded-3xl bg-white p-4 shadow-2xl">
                <QRCodeSVG value={joinUrl} size={fullscreen ? 240 : 190} level="M" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-300">Scan QR or visit</p>
                <p className="text-xs sm:text-sm font-mono text-amber-300 break-all">{joinUrl}</p>
              </div>
              <div className="w-full rounded-2xl border border-slate-800 bg-slate-950/80 py-3 px-4">
                <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">
                  4-Digit Room Code
                </p>
                <p className="text-4xl sm:text-5xl font-black tracking-[0.25em] text-amber-400 mt-1">
                  {event.code}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2">
                <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                  Join live from your phone!
                </h3>
                <p className="text-base sm:text-lg text-slate-300">
                  No app download or login required. Enter your name &amp; wing to play Bible
                  Trivia, vote in live polls, and share blessings together.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <div className="flex items-center justify-between text-sm font-bold text-slate-300">
                  <span>In the Room Now</span>
                  <span className="text-emerald-400 tabular-nums">{participants.length} players</span>
                </div>
                {participants.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    Waiting for congregation members to scan the QR code...
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto">
                    {participants.slice(0, 48).map((p) => (
                      <motion.span
                        key={p.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/90 px-3.5 py-1.5 text-sm font-semibold text-slate-100"
                      >
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        {p.name}
                        {p.team && <span className="text-xs text-amber-300">({p.team})</span>}
                      </motion.span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* QUIZ & POLL MODE */}
        {(isQuiz || isPoll) && (
          <div className="space-y-6">
            {!currentQuestion ? (
              <div className="text-center py-12 space-y-2">
                <p className="text-2xl font-bold text-slate-200">
                  No {isQuiz ? 'Quiz Question' : 'Poll'} Selected
                </p>
                <p className="text-slate-400">
                  Select a question or click &ldquo;Next Question&rdquo; in the Host Control Bar.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 border border-amber-400/30 px-4 py-1 text-sm font-bold text-amber-300">
                      {isQuiz ? (
                        <>
                          <Trophy className="h-4 w-4" /> Bible Trivia • {currentQuestion.points} pts
                        </>
                      ) : (
                        <>
                          <Vote className="h-4 w-4" /> Live Crowd Poll
                        </>
                      )}
                    </span>
                    <span className="rounded-full border border-slate-700 bg-slate-900 px-4 py-1 text-sm font-bold text-emerald-300 tabular-nums">
                      {activeResponses.length} / {participants.length} Responses
                    </span>
                  </div>

                  <CountdownTimer
                    secondsLeft={secondsLeft}
                    progress={progress}
                    isActive={event.round_state === 'active'}
                    size="lg"
                  />

                  {(() => {
                    const { en, ml } = formatBilingualPrompt(currentQuestion);
                    return (
                      <div className="space-y-1.5">
                        <h3
                          className={cn(
                            'font-extrabold text-white leading-tight',
                            fullscreen ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-3xl'
                          )}
                        >
                          {en}
                        </h3>
                        {ml && (
                          <p
                            className={cn(
                              'font-bold text-amber-200/95 leading-relaxed',
                              fullscreen ? 'text-xl sm:text-3xl' : 'text-lg sm:text-xl'
                            )}
                          >
                            {ml}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {currentQuestion.image_url && (
                    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70 max-h-64 flex justify-center">
                      <img
                        src={currentQuestion.image_url}
                        alt="Question visual"
                        onError={(e) => {
                          e.currentTarget.parentElement!.style.display = 'none';
                        }}
                        className="max-h-64 object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Options / Animated Bar Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentQuestion.options.map((opt, idx) => {
                    const theme = OPTION_THEMES[idx % OPTION_THEMES.length];
                    const votes = activeResponses.filter((r) => r.choice_index === idx).length;
                    const total = activeResponses.length;
                    const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
                    const isCorrectOption = isQuiz && currentQuestion.correct_index === idx;
                    const showBars = isPoll || isRevealed;

                    return (
                      <div
                        key={`${currentQuestion.id}-stage-${idx}`}
                        className={cn(
                          'relative overflow-hidden rounded-2xl border-2 p-4 sm:p-5 transition-all bg-slate-900/90',
                          isRevealed && isQuiz && isCorrectOption
                            ? 'border-emerald-400 ring-4 ring-emerald-400/30 bg-emerald-950/40'
                            : isRevealed && isQuiz && !isCorrectOption
                              ? 'border-slate-800 opacity-55'
                              : 'border-slate-700/80'
                        )}
                      >
                        {showBars && (
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                            className={cn('absolute inset-y-0 left-0 opacity-20', theme.bar)}
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={cn(
                                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold',
                                theme.badge
                              )}
                            >
                              {OPTION_LETTERS[idx]}
                            </span>
                            <span className="text-lg sm:text-xl font-bold text-white leading-snug">
                              {formatBilingualOption(opt, currentQuestion.options_ml, idx)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {showBars && (
                              <span className="text-base sm:text-lg font-extrabold tabular-nums text-slate-100">
                                {pct}%{' '}
                                <span className="text-xs font-normal text-slate-400">({votes})</span>
                              </span>
                            )}
                            {isRevealed && isQuiz && isCorrectOption && (
                              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* AFTER TIMEOUT / REVEAL: Scripture note (if any) + EVERY right-answer winner's name */}
                {isQuiz && isRevealed && (
                  <div className="space-y-4">
                    {(currentQuestion.reveal_note || currentQuestion.reveal_note_ml) && (
                      <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 space-y-1.5">
                        {currentQuestion.reveal_note && (
                          <p className="text-sm sm:text-base font-bold text-amber-200">
                            {currentQuestion.reveal_note}
                          </p>
                        )}
                        {currentQuestion.reveal_note_ml && (
                          <p className="text-sm sm:text-base font-semibold text-slate-200 leading-relaxed">
                            {currentQuestion.reveal_note_ml}
                          </p>
                        )}
                      </div>
                    )}
                    <CorrectWinnersBanner
                      responses={activeResponses}
                      participants={participants}
                      large={fullscreen}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* GRATITUDE & PRAYER WALL MODE */}
        {event.current_mode === 'wall' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Gratitude &amp; Prayer Wall
                </h3>
                <p className="text-slate-300 text-sm sm:text-base">
                  Share a prayer request or note of thanks from your phone.
                </p>
              </div>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-4 py-1.5 text-sm font-bold text-amber-300 tabular-nums">
                {wallPosts.length} Approved Notes
              </span>
            </div>

            {wallPosts.length === 0 ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-12 text-center text-slate-400">
                Waiting for approved notes from the congregation...
              </div>
            ) : (
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4 max-h-[540px] overflow-y-auto pr-1">
                {wallPosts.map((post) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      'break-inside-avoid rounded-2xl border p-5 space-y-3 shadow-lg',
                      post.type === 'gratitude'
                        ? 'border-amber-500/30 bg-gradient-to-br from-amber-950/35 to-slate-900'
                        : 'border-emerald-500/30 bg-gradient-to-br from-emerald-950/35 to-slate-900'
                    )}
                  >
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5',
                          post.type === 'gratitude' ? 'text-amber-300' : 'text-emerald-300'
                        )}
                      >
                        {post.type === 'gratitude' ? (
                          <Sparkles className="h-3.5 w-3.5" />
                        ) : (
                          <Heart className="h-3.5 w-3.5" />
                        )}
                        {post.type}
                      </span>
                      <span className="text-slate-400 normal-case font-semibold">
                        {post.author_name || 'Anonymous'}
                      </span>
                    </div>
                    <p className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed">
                      &ldquo;{post.content}&rdquo;
                    </p>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BLESSING MATCH MODE */}
        {event.current_mode === 'blessing' && (
          <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-950/30 via-slate-900 to-emerald-950/30 p-8 sm:p-12 text-center space-y-6">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-400/15 border border-amber-400/40 text-amber-300">
              <Gift className="h-10 w-10" />
            </div>
            <div className="max-w-2xl mx-auto space-y-3">
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                2027 Blessing Exchange
              </h3>
              <p className="text-lg text-slate-300">
                1. Write an encouraging verse or 2027 blessing on your phone.
                <br />
                2. When the host clicks <strong>Distribute Blessings</strong>, tap{' '}
                <strong>Receive Your Blessing</strong>!
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center justify-center gap-4 pt-2">
              <div className="rounded-2xl border border-slate-700 bg-slate-950/70 px-6 py-3">
                <div className="text-xs uppercase tracking-wider text-slate-400">
                  Approved Blessings
                </div>
                <div className="text-3xl font-extrabold text-amber-300 tabular-nums">
                  {blessings.length}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-700 bg-slate-950/70 px-6 py-3">
                <div className="text-xs uppercase tracking-wider text-slate-400">
                  Matched Participants
                </div>
                <div className="text-3xl font-extrabold text-emerald-400 tabular-nums">
                  {participants.filter((p) => Boolean(p.assigned_blessing_id)).length} /{' '}
                  {participants.length}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RESULTS / LEADERBOARD PODIUM MODE */}
        {event.current_mode === 'results' && (
          <div className="space-y-6">
            <div className="text-center space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
                <Trophy className="h-3.5 w-3.5" /> Celebration Podium
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
                Top 5 Leaders
              </h3>
            </div>
            <LeaderboardPodium participants={participants} limit={5} />
          </div>
        )}
      </div>
      <Footer className="pt-4 pb-0 border-t border-slate-800/60" />
    </div>
  );
}
