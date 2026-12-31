import { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Gift, Lock, Send, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { demoAddSubmission, isDemoEventId } from '../../lib/demoAdapter';
import type { EventRecord, ParticipantRecord, SubmissionRecord } from '../../types/database';

interface ParticipantBlessingViewProps {
  event: EventRecord;
  participant: ParticipantRecord;
  submissions: SubmissionRecord[];
  onRefreshParticipant: () => Promise<void>;
}

export function ParticipantBlessingView({
  event,
  participant,
  submissions,
  onRefreshParticipant,
}: ParticipantBlessingViewProps) {
  const [blessingText, setBlessingText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignedBlessing = participant.assigned_blessing_id
    ? submissions.find((s) => s.id === participant.assigned_blessing_id) || null
    : null;

  const handleSubmitBlessing = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = blessingText.trim();
    if (!trimmed || event.submissions_locked) return;

    setSubmitting(true);
    setError(null);
    try {
      if (isDemoEventId(event.id)) {
        demoAddSubmission({
          participantId: participant.id,
          type: 'blessing',
          authorName: anonymous ? null : participant.name,
          content: trimmed,
        });
        setBlessingText('');
        setSubmitted(true);
        return;
      }
      const { error: insertErr } = await supabase.from('submissions').insert({
        event_id: event.id,
        participant_id: participant.id,
        type: 'blessing',
        author_name: anonymous ? null : participant.name,
        content: trimmed,
        approved: false,
      });
      if (insertErr) throw insertErr;
      setBlessingText('');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send blessing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevealBlessing = async () => {
    setChecking(true);
    setError(null);
    try {
      await onRefreshParticipant();
      setRevealed(true);
      if (participant.assigned_blessing_id) {
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.7 } });
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Phase 1: Submit a 2027 blessing / Bible verse */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Phase 1 • Share
            </span>
            <h2 className="text-xl font-extrabold text-white">Send a 2027 Blessing</h2>
          </div>
        </div>

        <p className="text-sm text-slate-300">
          Write an encouraging Bible verse or short blessing (English or മലയാളം) for someone else in the room today.
        </p>

        {submitted ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300 space-y-2">
            <p>Blessing submitted! Thank you for encouraging a brother or sister in Christ.</p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-xs underline text-emerald-200"
            >
              Send another blessing
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitBlessing} className="space-y-3.5">
            <textarea
              rows={3}
              maxLength={320}
              value={blessingText}
              onChange={(e) => setBlessingText(e.target.value)}
              disabled={event.submissions_locked}
              placeholder="e.g. Psalm 121:8 — May the Lord watch over you! / ദൈവം നിങ്ങളെ അനുഗ്രഹിക്കട്ടെ"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-4 text-base leading-relaxed text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:opacity-50"
            />
            <label className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 cursor-pointer min-h-[56px]">
              <span className="text-sm font-semibold text-slate-200">Keep my name anonymous</span>
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="h-5 w-5 accent-amber-400 rounded"
              />
            </label>
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting || !blessingText.trim() || event.submissions_locked}
              className="w-full min-h-[56px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {event.submissions_locked ? (
                <>
                  <Lock className="h-5 w-5" />
                  <span>Submissions Locked</span>
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  <span>{submitting ? 'Sending...' : 'Submit Blessing'}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Phase 2: Receive Your Blessing */}
      <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Phase 2 • Receive
            </span>
            <h2 className="text-xl font-extrabold text-white">Your Personal Blessing</h2>
          </div>
        </div>

        {revealed && assignedBlessing ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl border border-amber-400/40 bg-slate-950/80 p-5 space-y-3 shadow-inner"
          >
            <p className="text-lg sm:text-xl font-semibold text-amber-50 leading-relaxed">
              &ldquo;{assignedBlessing.content}&rdquo;
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-amber-300 font-bold">
              <span>From: {assignedBlessing.author_name || 'A Friend in the Sanctuary'}</span>
              <span>2027 Blessing Match</span>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {revealed && !assignedBlessing && (
              <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-3.5 text-sm text-slate-300 text-center">
                Blessings haven&apos;t been distributed yet. Wait for the host&apos;s cue, then tap again!
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleRevealBlessing()}
              disabled={checking}
              className="w-full min-h-[60px] rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-extrabold text-lg shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-300 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <Gift className="h-5 w-5" />
              <span>
                {checking
                  ? 'Opening...'
                  : participant.assigned_blessing_id
                    ? 'Receive Your Blessing!'
                    : 'Receive Your Blessing'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
