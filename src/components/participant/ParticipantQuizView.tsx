import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, XCircle, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { formatBilingualOption, formatBilingualPrompt } from '../../lib/bilingualBibleQuiz';
import { cn, OPTION_LETTERS, OPTION_THEMES } from '../../lib/utils';
import { useCountdown } from '../../hooks/useCountdown';
import { CountdownTimer } from '../CountdownTimer';
import type {
  EventRecord,
  ParticipantRecord,
  QuestionRecord,
  ResponseRecord,
} from '../../types/database';

interface ParticipantQuizViewProps {
  event: EventRecord;
  question: QuestionRecord | null;
  participant: ParticipantRecord;
  responses: ResponseRecord[];
  onResponseSubmitted: (resp: ResponseRecord) => void;
}

export function ParticipantQuizView({
  event,
  question,
  participant,
  responses,
  onResponseSubmitted,
}: ParticipantQuizViewProps) {
  const [submittingIndex, setSubmittingIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isQuiz = event.current_mode === 'quiz';
  const existingResponse = question
    ? responses.find(
        (r) => r.question_id === question.id && r.participant_id === participant.id
      ) || null
    : null;

  const isActive = event.round_state === 'active' && !event.submissions_locked;
  const isRevealed = event.round_state === 'revealed';

  const { secondsLeft, progress, isExpired } = useCountdown({
    startedAt: event.round_started_at,
    durationSec: question?.timer_sec || 20,
    isActive: event.round_state === 'active',
  });

  useEffect(() => {
    setErrorMsg(null);
    setSubmittingIndex(null);
  }, [question?.id, event.round_state]);

  if (!question) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-8 text-center space-y-3">
        <p className="text-xl font-bold text-white">
          {isQuiz ? 'Next Bible Trivia Question Coming Up' : 'Live Crowd Poll Coming Up'}
        </p>
        <p className="text-slate-400">Keep your eyes on the big screen — the host is queuing the next prompt!</p>
      </div>
    );
  }

  const totalVotes = responses.filter((r) => r.question_id === question.id).length;

  const handleSelectOption = async (choiceIndex: number) => {
    if (existingResponse || !isActive || isExpired || submittingIndex !== null) return;

    setSubmittingIndex(choiceIndex);
    setErrorMsg(null);

    const startedMs = event.round_started_at
      ? new Date(event.round_started_at).getTime()
      : Date.now();
    const responseMs = Math.max(0, Date.now() - startedMs);

    try {
      const { data, error } = await supabase.rpc('submit_response', {
        p_event_id: event.id,
        p_question_id: question.id,
        p_participant_id: participant.id,
        p_choice_index: choiceIndex,
        p_response_ms: responseMs,
      });
      if (error) throw error;
      if (data) {
        onResponseSubmitted(data as ResponseRecord);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not record answer. Try again.');
    } finally {
      setSubmittingIndex(null);
    }
  };

  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            {isQuiz ? `Trivia • ${question.points} pts` : 'Live Poll'}
          </span>
          {event.submissions_locked && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300">
              <Lock className="h-3.5 w-3.5" /> Locked
            </span>
          )}
        </div>

        <CountdownTimer
          secondsLeft={secondsLeft}
          progress={progress}
          isActive={event.round_state === 'active'}
        />

        {(() => {
          const { en, ml } = formatBilingualPrompt(question);
          return (
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
                {en}
              </h2>
              {ml && (
                <p className="text-base sm:text-lg font-bold leading-relaxed text-amber-200/95">
                  {ml}
                </p>
              )}
            </div>
          );
        })()}

        {question.image_url && (
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
            <img
              src={question.image_url}
              alt="Question visual"
              onError={(e) => {
                e.currentTarget.parentElement!.style.display = 'none';
              }}
              className="w-full max-h-56 object-contain mx-auto"
            />
          </div>
        )}
      </div>

      {/* Status Banner when waiting for host to press Start Timer */}
      {!existingResponse && event.round_state === 'waiting' && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-center">
          <p className="text-sm font-bold text-amber-200">
            Get Ready! Answer buttons unlock as soon as the Host clicks Start Timer.
          </p>
        </div>
      )}

      {/* Feedback Banner when locked in or revealed */}
      {existingResponse && !isRevealed && (
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-center space-y-1"
        >
          <p className="text-lg font-extrabold text-emerald-300">
            {isQuiz ? 'Answer Locked In!' : 'Vote Recorded!'}
          </p>
          <p className="text-sm text-emerald-100/80">
            You chose option{' '}
            <span className="font-bold">{OPTION_LETTERS[existingResponse.choice_index]}</span>.
            Watch the projector for the reveal!
          </p>
        </motion.div>
      )}

      {isRevealed && isQuiz && (
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={cn(
            'rounded-2xl border p-4 text-center space-y-1',
            existingResponse?.is_correct
              ? 'border-emerald-400/50 bg-emerald-500/20'
              : 'border-rose-400/40 bg-rose-500/15'
          )}
        >
          {existingResponse ? (
            existingResponse.is_correct ? (
              <>
                <div className="inline-flex items-center gap-2 text-xl font-extrabold text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" />
                  <span>Right Answer!</span>
                </div>
                <p className="text-base font-bold text-amber-300 flex items-center justify-center gap-1">
                  <Zap className="h-4 w-4" />+{existingResponse.points_awarded} points earned!
                </p>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 text-xl font-extrabold text-rose-300">
                  <XCircle className="h-6 w-6" />
                  <span>Not quite this time!</span>
                </div>
                <p className="text-sm text-slate-300">
                  Correct answer:{' '}
                  <span className="font-bold text-emerald-300">
                    {OPTION_LETTERS[question.correct_index ?? 0]} —{' '}
                    {question.options[question.correct_index ?? 0]}
                  </span>
                </p>
              </>
            )
          ) : (
            <p className="text-base font-bold text-slate-200">
              Time&apos;s up! Correct answer:{' '}
              <span className="text-emerald-300">
                {OPTION_LETTERS[question.correct_index ?? 0]} —{' '}
                {question.options[question.correct_index ?? 0]}
              </span>
            </p>
          )}
        </motion.div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* High-contrast, large >=56px accessible tap buttons */}
      <div className="grid grid-cols-1 gap-3">
        {question.options.map((optionText, idx) => {
          const theme = OPTION_THEMES[idx % OPTION_THEMES.length];
          const isChosen = existingResponse?.choice_index === idx;
          const isCorrectOption = isQuiz && question.correct_index === idx;
          const optionVotes = responses.filter(
            (r) => r.question_id === question.id && r.choice_index === idx
          ).length;
          const pct = totalVotes > 0 ? Math.round((optionVotes / totalVotes) * 100) : 0;

          const disabled =
            Boolean(existingResponse) || !isActive || isExpired || submittingIndex !== null;

          return (
            <button
              key={`${question.id}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => void handleSelectOption(idx)}
              className={cn(
                'relative w-full min-h-[64px] rounded-2xl border-2 px-4 py-3.5 text-left transition-all flex items-center justify-between gap-3 overflow-hidden',
                theme.bg,
                theme.border,
                isChosen && 'ring-4 ring-white shadow-xl scale-[1.01]',
                isRevealed && isQuiz && isCorrectOption && 'ring-4 ring-emerald-300 brightness-110',
                isRevealed && isQuiz && !isCorrectOption && 'opacity-50',
                !isRevealed && existingResponse && !isChosen && 'opacity-55',
                !isRevealed && (!isActive || isExpired) && !isChosen && 'opacity-65 cursor-not-allowed'
              )}
            >
              <div className="flex items-center gap-3.5 z-10 min-w-0">
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold',
                    theme.badge
                  )}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="text-base sm:text-lg font-bold text-white leading-snug">
                  {formatBilingualOption(optionText, question.options_ml, idx)}
                </span>
              </div>

              <div className="z-10 shrink-0 flex items-center gap-2">
                {isRevealed && !isQuiz && (
                  <span className="rounded-lg bg-slate-950/60 px-2.5 py-1 text-sm font-extrabold text-white tabular-nums">
                    {pct}%
                  </span>
                )}
                {isChosen && (
                  <span className="rounded-full bg-white text-slate-950 px-2.5 py-0.5 text-xs font-extrabold uppercase">
                    Your Pick
                  </span>
                )}
                {isRevealed && isQuiz && isCorrectOption && (
                  <CheckCircle2 className="h-6 w-6 text-white drop-shadow" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
