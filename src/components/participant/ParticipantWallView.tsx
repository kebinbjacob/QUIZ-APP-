import { useState } from 'react';
import { Heart, Lock, Send, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { demoAddSubmission, isDemoEventId } from '../../lib/demoAdapter';
import { cn } from '../../lib/utils';
import type { EventRecord, ParticipantRecord, SubmissionRecord } from '../../types/database';

interface ParticipantWallViewProps {
  event: EventRecord;
  participant: ParticipantRecord;
  submissions: SubmissionRecord[];
}

export function ParticipantWallView({
  event,
  participant,
  submissions,
}: ParticipantWallViewProps) {
  const [wallType, setWallType] = useState<'gratitude' | 'prayer'>('gratitude');
  const [content, setContent] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const wallPosts = submissions.filter(
    (s) => s.type === 'gratitude' || s.type === 'prayer'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    if (event.submissions_locked) {
      setError('Wall submissions are currently paused by the host.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (isDemoEventId(event.id)) {
        demoAddSubmission({
          participantId: participant.id,
          type: wallType,
          authorName: anonymous ? null : participant.name,
          content: trimmed,
        });
        setContent('');
        setSentCount((c) => c + 1);
        return;
      }
      const { error: insertErr } = await supabase.from('submissions').insert({
        event_id: event.id,
        participant_id: participant.id,
        type: wallType,
        author_name: anonymous ? null : participant.name,
        content: trimmed,
        approved: false,
      });
      if (insertErr) throw insertErr;
      setContent('');
      setSentCount((c) => c + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send submission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-white">Gratitude &amp; Prayer Wall</h2>
          <p className="text-sm text-slate-300">
            Share a short thank-you note or prayer request in English or മലയാളം for the sanctuary screen.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setWallType('gratitude')}
            className={cn(
              'min-h-[56px] rounded-2xl border font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all',
              wallType === 'gratitude'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-950/70 text-slate-300'
            )}
          >
            <Sparkles className="h-4 w-4" />
            Gratitude
          </button>
          <button
            type="button"
            onClick={() => setWallType('prayer')}
            className={cn(
              'min-h-[56px] rounded-2xl border font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all',
              wallType === 'prayer'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-slate-950/70 text-slate-300'
            )}
          >
            <Heart className="h-4 w-4" />
            Prayer Request
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            rows={3}
            maxLength={280}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={event.submissions_locked}
            placeholder={
              wallType === 'gratitude'
                ? 'What are you thankful to God for? (English or മലയാളം)'
                : 'How can the church pray with you? (English or മലയാളം)'
            }
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-4 text-base leading-relaxed text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:opacity-50"
          />

          <label className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 cursor-pointer min-h-[56px]">
            <span className="text-sm font-semibold text-slate-200">Post Anonymously</span>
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

          {sentCount > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-300">
              Sent! Your note is in the host moderation queue and will appear once approved.
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !content.trim() || event.submissions_locked}
            className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {event.submissions_locked ? (
              <>
                <Lock className="h-5 w-5" />
                <span>Submissions Locked</span>
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                <span>{submitting ? 'Sending...' : 'Send to Wall'}</span>
              </>
            )}
          </button>
        </form>
      </div>

      {wallPosts.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            Live Approved Notes ({wallPosts.length})
          </h3>
          <div className="space-y-2.5">
            {wallPosts.slice(0, 12).map((post) => (
              <div
                key={post.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={cn(
                      'font-bold uppercase tracking-wider',
                      post.type === 'gratitude' ? 'text-amber-300' : 'text-emerald-300'
                    )}
                  >
                    {post.type === 'gratitude' ? 'Gratitude' : 'Prayer'}
                  </span>
                  <span className="text-slate-400">{post.author_name || 'Anonymous'}</span>
                </div>
                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">{post.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
