import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, EyeOff, Gift, RefreshCw, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getDemoState, isDemoEventId, saveDemoState, subscribeDemoState } from '../../lib/demoAdapter';
import { cn } from '../../lib/utils';
import type { SubmissionRecord } from '../../types/database';

interface ModerationQueueProps {
  eventId: string;
  pin: string;
  onDistributeBlessings: () => Promise<void>;
  distributing: boolean;
  blessingResultMsg: string | null;
}

export function ModerationQueue({
  eventId,
  pin,
  onDistributeBlessings,
  distributing,
  blessingResultMsg,
}: ModerationQueueProps) {
  const [items, setItems] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'blessing' | 'wall'>('all');

  const fetchAllSubmissions = useCallback(async () => {
    if (isDemoEventId(eventId)) {
      setItems(getDemoState().submissions);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('host_list_submissions', {
        p_event_id: eventId,
        p_pin: pin,
      });
      if (!error && data) {
        setItems(data as SubmissionRecord[]);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, pin]);

  useEffect(() => {
    void fetchAllSubmissions();

    if (isDemoEventId(eventId)) {
      return subscribeDemoState((state) => {
        setItems(state.submissions);
      });
    }

    // Poll periodically + listen to realtime inserts so pending items show immediately
    const channel = supabase
      .channel(`host-mod:${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'submissions', filter: `event_id=eq.${eventId}` },
        () => {
          void fetchAllSubmissions();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      void fetchAllSubmissions();
    }, 6000);

    return () => {
      clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [eventId, fetchAllSubmissions]);

  const handleToggleApprove = async (sub: SubmissionRecord) => {
    if (isDemoEventId(eventId)) {
      const state = getDemoState();
      state.submissions = state.submissions.map((item) =>
        item.id === sub.id ? { ...item, approved: !sub.approved } : item
      );
      saveDemoState(state);
      setItems(state.submissions);
      return;
    }
    const { data, error } = await supabase.rpc('host_moderate_submission', {
      p_event_id: eventId,
      p_pin: pin,
      p_submission_id: sub.id,
      p_approved: !sub.approved,
    });
    if (!error && data) {
      setItems((prev) => prev.map((item) => (item.id === sub.id ? (data as SubmissionRecord) : item)));
    }
  };

  const handleDelete = async (id: string) => {
    if (isDemoEventId(eventId)) {
      const state = getDemoState();
      state.submissions = state.submissions.filter((item) => item.id !== id);
      saveDemoState(state);
      setItems(state.submissions);
      return;
    }
    const { error } = await supabase.rpc('host_delete_submission', {
      p_event_id: eventId,
      p_pin: pin,
      p_submission_id: id,
    });
    if (!error) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const pendingCount = items.filter((i) => !i.approved).length;
  const approvedBlessingsCount = items.filter((i) => i.type === 'blessing' && i.approved).length;

  const filteredItems = items.filter((item) => {
    if (filter === 'pending') return !item.approved;
    if (filter === 'blessing') return item.type === 'blessing';
    if (filter === 'wall') return item.type === 'gratitude' || item.type === 'prayer';
    return true;
  });

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
            Wall &amp; Blessings Moderation
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-extrabold text-slate-950 tabular-nums">
                {pendingCount} pending
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-400">
            Approve notes before they appear on the projector or enter the Blessing Match pool.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchAllSubmissions()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
          <button
            type="button"
            disabled={distributing || approvedBlessingsCount === 0}
            onClick={() => void onDistributeBlessings()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-50"
          >
            <Gift className="h-4 w-4" />
            {distributing
              ? 'Matching...'
              : `Distribute Blessings (${approvedBlessingsCount})`}
          </button>
        </div>
      </div>

      {blessingResultMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200">
          {blessingResultMsg}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All (${items.length})` },
            { id: 'pending', label: `Pending (${pendingCount})` },
            { id: 'wall', label: 'Wall Notes' },
            { id: 'blessing', label: 'Blessings' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              'rounded-xl px-3 py-1.5 text-xs font-bold transition-colors',
              filter === tab.id
                ? 'bg-slate-700 text-white'
                : 'bg-slate-950/60 text-slate-400 hover:text-slate-200'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
            No submissions in this view yet.
          </div>
        ) : (
          filteredItems.map((sub) => (
            <div
              key={sub.id}
              className={cn(
                'rounded-2xl border p-3.5 flex items-start justify-between gap-3',
                sub.approved
                  ? 'border-emerald-500/30 bg-slate-950/60'
                  : 'border-amber-500/40 bg-amber-950/20'
              )}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase',
                      sub.type === 'blessing'
                        ? 'bg-amber-500/20 text-amber-300'
                        : sub.type === 'prayer'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-sky-500/20 text-sky-300'
                    )}
                  >
                    {sub.type}
                  </span>
                  <span className="font-semibold text-slate-300">
                    {sub.author_name || 'Anonymous'}
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-bold uppercase',
                      sub.approved ? 'text-emerald-400' : 'text-amber-300'
                    )}
                  >
                    {sub.approved ? 'Approved' : 'Needs Review'}
                  </span>
                </div>
                <p className="text-sm text-slate-100 leading-snug">{sub.content}</p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggleApprove(sub)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold border transition-colors',
                    sub.approved
                      ? 'border-slate-700 bg-slate-900 text-slate-300 hover:text-amber-300'
                      : 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  )}
                >
                  {sub.approved ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(sub.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                  title="Delete submission"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
