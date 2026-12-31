import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Flame, LogOut, Sparkles, Trophy, Users } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  clearStoredParticipantSession,
  generateUuid,
  getStoredParticipantSession,
  saveStoredParticipantSession,
} from '../lib/utils';
import { useEventSync } from '../hooks/useEventSync';
import type { EventRecord, ResponseRecord, StoredParticipantSession } from '../types/database';
import { SetupNotice } from '../components/SetupNotice';
import { JoinForm } from '../components/participant/JoinForm';
import { ParticipantQuizView } from '../components/participant/ParticipantQuizView';
import { ParticipantWallView } from '../components/participant/ParticipantWallView';
import { ParticipantBlessingView } from '../components/participant/ParticipantBlessingView';
import { LeaderboardPodium } from '../components/LeaderboardPodium';
import { Footer } from '../components/Footer';

export function ParticipantPage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const [session, setSession] = useState<StoredParticipantSession | null>(() => {
    const existing = getStoredParticipantSession();
    if (!existing) return null;
    if (routeCode && existing.event_code !== routeCode.toUpperCase()) {
      return null;
    }
    return existing;
  });
  const [restoring, setRestoring] = useState<boolean>(Boolean(session));

  const {
    event,
    participants,
    responses,
    submissions,
    currentQuestion,
    currentParticipant,
    loading,
    setResponses,
    refreshParticipants,
    sendBroadcast,
  } = useEventSync({
    eventId: session?.event_id || null,
    participantId: session?.session_id || null,
  });

  // Ensure participant row exists in DB on reconnect / refresh
  useEffect(() => {
    if (!session || !isSupabaseConfigured) {
      setRestoring(false);
      return;
    }

    let cancelled = false;
    const verifyParticipant = async () => {
      try {
        const { data: ev } = await supabase
          .from('events')
          .select('id')
          .eq('id', session.event_id)
          .maybeSingle();

        if (!ev) {
          clearStoredParticipantSession();
          if (!cancelled) setSession(null);
          return;
        }

        const { data: existingPart } = await supabase
          .from('participants')
          .select('id')
          .eq('id', session.session_id)
          .maybeSingle();

        if (!existingPart) {
          await supabase.from('participants').insert({
            id: session.session_id,
            event_id: session.event_id,
            name: session.name,
            team: session.team || null,
          });
          await refreshParticipants();
        }
      } finally {
        if (!cancelled) setRestoring(false);
      }
    };

    void verifyParticipant();
    return () => {
      cancelled = true;
    };
  }, [session, refreshParticipants]);

  // Return participant cleanly to Join screen when host resets the quiz
  useEffect(() => {
    const handleQuizReset = () => {
      clearStoredParticipantSession();
      setSession(null);
      setResponses([]);
    };
    window.addEventListener('sanctuary-quiz-reset', handleQuizReset);
    return () => {
      window.removeEventListener('sanctuary-quiz-reset', handleQuizReset);
    };
  }, [setResponses]);

  // Celebration confetti on results screen
  useEffect(() => {
    if (event?.current_mode === 'results' && currentParticipant) {
      const sorted = [...participants].sort((a, b) => b.score - a.score);
      const rank = sorted.findIndex((p) => p.id === currentParticipant.id) + 1;
      if (rank >= 1 && rank <= 3) {
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.65 } });
      }
    }
  }, [event?.current_mode, currentParticipant, participants]);

  if (!isSupabaseConfigured) {
    return <SetupNotice />;
  }

  const handleJoin = async ({
    event: targetEvent,
    name,
    team,
  }: {
    event: EventRecord;
    name: string;
    team: string;
  }) => {
    const newSessionId = generateUuid();
    const { error } = await supabase.from('participants').insert({
      id: newSessionId,
      event_id: targetEvent.id,
      name,
      team: team || null,
    });
    if (error) throw error;

    const nextSession: StoredParticipantSession = {
      session_id: newSessionId,
      event_id: targetEvent.id,
      event_code: targetEvent.code,
      name,
      team,
    };
    saveStoredParticipantSession(nextSession);
    setSession(nextSession);
  };

  const handleLeave = () => {
    clearStoredParticipantSession();
    setSession(null);
  };

  const handleResponseSubmitted = (resp: ResponseRecord) => {
    setResponses((prev) => {
      if (prev.some((r) => r.id === resp.id)) return prev;
      return [...prev, resp];
    });
    void refreshParticipants();
    void sendBroadcast({
      type: 'response_submitted',
      itemId: resp.question_id,
    });
  };

  if (!session) {
    return <JoinForm initialCode={routeCode} onJoin={handleJoin} />;
  }

  if (restoring || loading || !event) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="h-10 w-10 rounded-full border-4 border-amber-400 border-t-transparent animate-spin" />
        <p className="text-slate-300 font-semibold">Syncing with Sanctuary screen...</p>
      </div>
    );
  }

  const activeParticipant = currentParticipant || {
    id: session.session_id,
    event_id: session.event_id,
    name: session.name,
    team: session.team || null,
    score: 0,
    streak: 0,
    assigned_blessing_id: null,
    joined_at: new Date().toISOString(),
  };

  const sortedLeaderboard = [...participants].sort(
    (a, b) => b.score - a.score || a.joined_at.localeCompare(b.joined_at)
  );
  const myRank = Math.max(
    1,
    sortedLeaderboard.findIndex((p) => p.id === activeParticipant.id) + 1
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0f172a] via-[#111c36] to-[#090e1a] pb-10">
      {/* Top Compact Status Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#0f172a]/90 backdrop-blur px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300 truncate">
                {event.title} • {event.code}
              </p>
            </div>
            <p className="text-sm font-extrabold text-white truncate">
              {activeParticipant.name}
              {activeParticipant.team ? ` • ${activeParticipant.team}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-right">
              <div className="text-xs text-slate-400 leading-none">Score</div>
              <div className="text-sm font-extrabold text-emerald-400 tabular-nums">
                {activeParticipant.score.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLeave}
              title="Leave Room"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {event.current_mode === 'lobby' && (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
              <Sparkles className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                Welcome, {activeParticipant.name}!
              </h1>
              {activeParticipant.team && (
                <span className="inline-flex rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 text-sm font-bold text-amber-300">
                  Team: {activeParticipant.team}
                </span>
              )}
              <p className="text-base text-slate-300 pt-1">
                You&apos;re connected! Your screen will switch automatically whenever the host
                starts a quiz, poll, prayer wall, or blessing match.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 flex items-center justify-center gap-3">
              <Users className="h-5 w-5 text-emerald-400" />
              <span className="text-lg font-extrabold text-white tabular-nums">
                {participants.length}
              </span>
              <span className="text-sm text-slate-400 font-medium">
                {participants.length === 1 ? 'person joined' : 'people joined in room'}
              </span>
            </div>
          </div>
        )}

        {(event.current_mode === 'quiz' || event.current_mode === 'poll') && (
          <ParticipantQuizView
            event={event}
            question={currentQuestion}
            participant={activeParticipant}
            responses={responses}
            onResponseSubmitted={handleResponseSubmitted}
          />
        )}

        {event.current_mode === 'wall' && (
          <ParticipantWallView
            event={event}
            participant={activeParticipant}
            submissions={submissions}
            onSubmissionSent={() => void sendBroadcast({ type: 'submission_added' })}
          />
        )}

        {event.current_mode === 'blessing' && (
          <ParticipantBlessingView
            event={event}
            participant={activeParticipant}
            submissions={submissions}
            onRefreshParticipant={refreshParticipants}
            onSubmissionSent={() => void sendBroadcast({ type: 'submission_added' })}
          />
        )}

        {event.current_mode === 'results' && (
          <div className="space-y-5">
            <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-br from-amber-500/20 via-slate-900 to-slate-900 p-6 text-center space-y-4 shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-slate-950">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Final Standings
                </p>
                <h2 className="text-3xl font-extrabold text-white tabular-nums">
                  Rank #{myRank}{' '}
                  <span className="text-base font-normal text-slate-400">
                    of {sortedLeaderboard.length}
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-xs text-slate-400">Total Score</div>
                  <div className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                    {activeParticipant.score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-xs text-slate-400">Active Streak</div>
                  <div className="text-2xl font-extrabold text-amber-300 tabular-nums flex items-center justify-center gap-1">
                    <Flame className="h-5 w-5" />
                    {activeParticipant.streak}x
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 shadow-xl">
              <h3 className="text-lg font-extrabold text-white mb-2 text-center">
                Top 5 Podium
              </h3>
              <LeaderboardPodium participants={participants} limit={5} />
            </div>
          </div>
        )}
      </main>
      <Footer className="pt-8" />
    </div>
  );
}
