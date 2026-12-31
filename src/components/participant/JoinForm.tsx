import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Users, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  DEMO_EVENT_CODE,
  getDemoState,
  isDemoModeEnabled,
} from '../../lib/demoAdapter';
import type { EventRecord } from '../../types/database';
import { cn } from '../../lib/utils';

interface JoinFormProps {
  initialCode?: string;
  onJoin: (params: { event: EventRecord; name: string; team: string }) => Promise<void>;
}

const DEFAULT_TEAMS = ['Left Wing', 'Right Wing', 'Youth', 'Family'];

export function JoinForm({ initialCode = '', onJoin }: JoinFormProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [name, setName] = useState('');
  const [team, setTeam] = useState('');
  const [matchedEvent, setMatchedEvent] = useState<EventRecord | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      setMatchedEvent(null);
      return;
    }

    let cancelled = false;
    if (!isSupabaseConfigured && isDemoModeEnabled()) {
      if (clean === DEMO_EVENT_CODE) {
        setMatchedEvent(getDemoState().event);
      } else {
        setMatchedEvent(null);
      }
      setCheckingCode(false);
      return;
    }

    setCheckingCode(true);
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('events')
        .select('*')
        .eq('code', clean)
        .maybeSingle();

      if (!cancelled) {
        setMatchedEvent((data as EventRecord) || null);
        setCheckingCode(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code]);

  const teams = matchedEvent?.teams?.length ? matchedEvent.teams : DEFAULT_TEAMS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();

    if (cleanCode.length < 4) {
      setError('Please enter the 4-character room code shown on the screen.');
      return;
    }
    if (!cleanName) {
      setError('Please enter your name or family name.');
      return;
    }

    setSubmitting(true);
    try {
      let targetEvent = matchedEvent;
      if (!isSupabaseConfigured && isDemoModeEnabled()) {
        if (cleanCode === DEMO_EVENT_CODE) {
          targetEvent = getDemoState().event;
        } else {
          setError(`In Demo Mode, use room code "${DEMO_EVENT_CODE}".`);
          setSubmitting(false);
          return;
        }
      } else if (!targetEvent || targetEvent.code !== cleanCode) {
        const { data, error: evErr } = await supabase
          .from('events')
          .select('*')
          .eq('code', cleanCode)
          .maybeSingle();
        if (evErr) throw evErr;
        if (!data) {
          setError(`No active event found for code "${cleanCode}". Check the projector screen.`);
          setSubmitting(false);
          return;
        }
        targetEvent = data as EventRecord;
      }

      await onJoin({
        event: targetEvent,
        name: cleanName,
        team: team || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0f172a] via-[#111c36] to-[#090e1a] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto pt-4 sm:pt-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Sanctuary Live
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Join the Event
          </h1>
          <p className="text-base text-slate-300">
            No app download or login needed. Play along live!
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 sm:p-7 shadow-2xl space-y-5 backdrop-blur"
        >
          <div className="space-y-2">
            <label htmlFor="room-code" className="block text-sm font-bold text-slate-200">
              Room Code
            </label>
            <input
              id="room-code"
              type="text"
              maxLength={6}
              autoCapitalize="characters"
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="e.g. HOPE"
              className="w-full min-h-[56px] rounded-2xl border border-slate-700 bg-slate-950 px-4 text-center text-2xl font-extrabold tracking-[0.25em] text-amber-300 placeholder:text-slate-600 placeholder:tracking-normal placeholder:text-base focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
            {checkingCode && (
              <p className="text-xs text-slate-400 text-center">Looking up room...</p>
            )}
            {matchedEvent && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-sm font-semibold text-emerald-300">
                Connected: {matchedEvent.title}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="participant-name" className="block text-sm font-bold text-slate-200">
              Your Name / Family Name
            </label>
            <input
              id="participant-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. David & Sarah"
              className="w-full min-h-[56px] rounded-2xl border border-slate-700 bg-slate-950 px-4 text-lg font-semibold text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-amber-400" />
                Team / Wing <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              {team && (
                <button
                  type="button"
                  onClick={() => setTeam('')}
                  className="text-xs text-slate-400 hover:text-slate-200 underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {teams.map((t) => {
                const selected = team === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTeam(selected ? '' : t)}
                    className={cn(
                      'min-h-[56px] rounded-2xl border px-3 py-2 text-sm sm:text-base font-bold transition-all',
                      selected
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-2 ring-amber-400/40'
                        : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[60px] rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 text-lg font-extrabold shadow-lg shadow-amber-500/20 hover:from-amber-400 hover:to-amber-300 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span>{submitting ? 'Joining...' : 'Enter Sanctuary Room'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </form>
      </div>

      <div className="max-w-md w-full mx-auto pt-6 pb-2 text-center">
        <Link
          to="/host"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-300 transition-colors"
        >
          <ShieldCheck className="h-4 w-4" />
          Host / MC Control Panel
        </Link>
      </div>
    </div>
  );
}
