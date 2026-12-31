import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  KeyRound,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  RotateCcw,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import { DEFAULT_HOST_PIN, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  BILINGUAL_BIBLE_QUIZ,
  FULL_22_BIBLE_QUIZ,
  HARDER_BIBLE_QUIZ,
  importQuizBankToEvent,
} from '../lib/bilingualBibleQuiz';
import {
  clearStoredHostAuth,
  cn,
  exportLeaderboardToCsv,
  generateRoomCode,
  getStoredHostAuth,
  saveStoredHostAuth,
} from '../lib/utils';
import { useEventSync } from '../hooks/useEventSync';
import type { EventMode, EventRecord, QuestionRecord } from '../types/database';
import { SetupNotice } from '../components/SetupNotice';
import { ProjectorStage } from '../components/host/ProjectorStage';
import { QuestionManager } from '../components/host/QuestionManager';
import { ModerationQueue } from '../components/host/ModerationQueue';
import { Footer } from '../components/Footer';

const MODES: { id: EventMode; label: string }[] = [
  { id: 'lobby', label: 'Lobby' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'poll', label: 'Poll' },
  { id: 'wall', label: 'Wall' },
  { id: 'blessing', label: 'Blessing' },
  { id: 'results', label: 'Results' },
];

export function HostPage() {
  const { eventId: routeEventId } = useParams<{ eventId?: string }>();
  const navigate = useNavigate();

  const [recentEvents, setRecentEvents] = useState<EventRecord[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  // Create event form
  const [newTitle, setNewTitle] = useState('Watchnight Celebration 2027');
  const [newCode, setNewCode] = useState(() => generateRoomCode());
  const [newPin, setNewPin] = useState(DEFAULT_HOST_PIN);
  const [newTeams, setNewTeams] = useState('Left Wing, Right Wing, Youth, Family');
  const [newBankPreset, setNewBankPreset] = useState<'none' | 'full22' | 'picture12' | 'harder10'>('full22');
  const [creating, setCreating] = useState(false);

  // PIN unlock state for selected event
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>(() => {
    if (!routeEventId) return null;
    return getStoredHostAuth(routeEventId)?.pin || null;
  });
  const [authError, setAuthError] = useState<string | null>(null);

  // Host UI controls
  const [bigScreenMode, setBigScreenMode] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [distributing, setDistributing] = useState(false);
  const [blessingMsg, setBlessingMsg] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const {
    event,
    participants,
    questions,
    activeResponses,
    submissions,
    currentQuestion,
    setEvent,
    refreshAll,
    refreshQuestions,
    refreshParticipants,
    sendBroadcast,
  } = useEventSync({
    eventId: routeEventId && verifiedPin ? routeEventId : null,
  });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const loadEvents = async () => {
      setLoadingEvents(true);
      const { data } = await supabase
        .from('events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(12);
      setRecentEvents((data as EventRecord[]) || []);
      setLoadingEvents(false);
    };
    void loadEvents();
  }, [routeEventId]);

  useEffect(() => {
    if (!routeEventId) {
      setVerifiedPin(null);
      return;
    }
    const stored = getStoredHostAuth(routeEventId);
    if (stored) {
      setVerifiedPin(stored.pin);
    } else {
      setVerifiedPin(null);
    }
  }, [routeEventId]);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setCreating(true);
    try {
      const parsedTeams = newTeams
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const { data, error } = await supabase.rpc('host_create_event', {
        p_title: newTitle.trim() || 'Church Special Program',
        p_code: newCode.trim().toUpperCase(),
        p_pin: newPin.trim(),
        p_teams: parsedTeams.length ? parsedTeams : ['Left Wing', 'Right Wing', 'Youth', 'Family'],
      });
      if (error) throw error;
      const created = data as EventRecord;
      if (newBankPreset === 'full22') {
        await importQuizBankToEvent(created.id, newPin.trim(), FULL_22_BIBLE_QUIZ, 0);
      } else if (newBankPreset === 'picture12') {
        await importQuizBankToEvent(created.id, newPin.trim(), BILINGUAL_BIBLE_QUIZ, 0);
      } else if (newBankPreset === 'harder10') {
        await importQuizBankToEvent(created.id, newPin.trim(), HARDER_BIBLE_QUIZ, 0);
      }
      saveStoredHostAuth({ eventId: created.id, pin: newPin.trim() });
      setVerifiedPin(newPin.trim());
      navigate(`/host/${created.id}`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to create event.');
    } finally {
      setCreating(false);
    }
  };

  const handleUnlockEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeEventId) return;
    setAuthError(null);
    const { data, error } = await supabase.rpc('verify_host_pin', {
      p_event_id: routeEventId,
      p_pin: pinInput.trim(),
    });
    if (error || !data) {
      setAuthError('Incorrect Host PIN. Please try again.');
      return;
    }
    saveStoredHostAuth({ eventId: routeEventId, pin: pinInput.trim() });
    setVerifiedPin(pinInput.trim());
    setPinInput('');
  };

  const updateEventState = useCallback(
    async (
      params: {
        title?: string;
        mode?: EventMode;
        itemId?: string | null;
        roundState?: 'waiting' | 'active' | 'revealed';
        roundStartedAt?: string | null;
        submissionsLocked?: boolean;
        clearItem?: boolean;
        clearStartedAt?: boolean;
      },
      broadcastType: 'mode_change' | 'round_start' | 'round_reveal' = 'mode_change'
    ) => {
      if (!event || !verifiedPin) return;
      const { data, error } = await supabase.rpc('host_update_event', {
        p_event_id: event.id,
        p_pin: verifiedPin,
        p_title: params.title ?? null,
        p_current_mode: params.mode ?? null,
        p_current_item_id: params.itemId ?? null,
        p_round_state: params.roundState ?? null,
        p_round_started_at: params.roundStartedAt ?? null,
        p_submissions_locked: params.submissionsLocked ?? null,
        p_clear_item: params.clearItem ?? false,
        p_clear_started_at: params.clearStartedAt ?? false,
      });
      if (error) {
        showToast(error.message);
        return;
      }
      if (data) {
        const updated = data as EventRecord;
        setEvent(updated);
        await sendBroadcast({
          type: broadcastType,
          title: updated.title,
          mode: updated.current_mode,
          itemId: updated.current_item_id,
          roundState: updated.round_state,
          roundStartedAt: updated.round_started_at,
          submissionsLocked: updated.submissions_locked,
        });
      }
    },
    [event, verifiedPin, setEvent, sendBroadcast]
  );

  const handleModeSwitch = async (mode: EventMode) => {
    let nextItemId = event?.current_item_id ?? null;
    if (mode === 'quiz' || mode === 'poll') {
      const matching = questions.filter((q) => q.type === mode);
      const currentMatches = matching.some((q) => q.id === nextItemId);
      if (!currentMatches) {
        nextItemId = matching[0]?.id ?? null;
      }
    }

    await updateEventState({
      mode,
      itemId: nextItemId,
      roundState: 'waiting',
      clearItem: !nextItemId && (mode === 'quiz' || mode === 'poll'),
      clearStartedAt: true,
    });
  };

  const handleNextQuestion = async () => {
    if (!event) return;
    const targetType = event.current_mode === 'poll' ? 'poll' : 'quiz';
    const pool = questions.filter((q) => q.type === targetType);
    if (pool.length === 0) {
      showToast(`No ${targetType} items available. Add some in Questions & Polls.`);
      return;
    }
    const currIdx = pool.findIndex((q) => q.id === event.current_item_id);
    const nextItem = pool[(currIdx + 1) % pool.length];
    await updateEventState({
      mode: targetType,
      itemId: nextItem.id,
      roundState: 'waiting',
      submissionsLocked: false,
      clearStartedAt: true,
    });
  };

  const handleStartTimer = async () => {
    if (!event) return;
    if ((event.current_mode === 'quiz' || event.current_mode === 'poll') && !currentQuestion) {
      showToast('Cue a question first or click Next Question.');
      return;
    }
    const nowIso = new Date().toISOString();
    await updateEventState(
      {
        roundState: 'active',
        roundStartedAt: nowIso,
        submissionsLocked: false,
      },
      'round_start'
    );
  };

  const handleRevealAnswer = useCallback(async () => {
    if (!event || event.round_state === 'revealed') return;
    await updateEventState({ roundState: 'revealed' }, 'round_reveal');
    await refreshParticipants();
  }, [event, updateEventState, refreshParticipants]);

  const handleLaunchSpecificQuestion = async (q: QuestionRecord) => {
    await updateEventState({
      mode: q.type,
      itemId: q.id,
      roundState: 'waiting',
      submissionsLocked: false,
      clearStartedAt: true,
    });
    await sendBroadcast({ type: 'questions_updated' });
  };

  const handleDistributeBlessings = async () => {
    if (!event) return;
    setDistributing(true);
    setBlessingMsg(null);
    try {
      const { data, error } = await supabase.rpc('distribute_blessings', {
        event_uuid: event.id,
      });
      if (error) throw error;
      await refreshParticipants();
      await sendBroadcast({ type: 'blessings_distributed' });
      setBlessingMsg(
        `Blessings distributed! ${data ?? 0} participants now have a unique personal blessing ready.`
      );
    } catch (err) {
      setBlessingMsg(
        err instanceof Error ? err.message : 'Could not distribute blessings yet.'
      );
    } finally {
      setDistributing(false);
    }
  };

  const handleSaveTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = titleDraft.trim();
    if (!trimmed) return;
    await updateEventState({ title: trimmed });
    setEditingTitle(false);
    showToast('Event name updated!');
  };

  const handleResetQuiz = async () => {
    if (!event || !verifiedPin) return;
    const { error } = await supabase.rpc('host_reset_quiz', {
      p_event_id: event.id,
      p_pin: verifiedPin,
    });
    if (error) {
      showToast(error.message);
      return;
    }
    setConfirmingReset(false);
    await sendBroadcast({ type: 'quiz_reset' });
    await refreshAll();
    showToast('Quiz, responses, and all participants have been reset.');
  };

  if (!isSupabaseConfigured) {
    return <SetupNotice />;
  }

  // 1. Event Selector / Creator when on /host
  if (!routeEventId) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-slate-100 p-4 sm:p-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-amber-300 mb-2"
              >
                <ArrowLeft className="h-4 w-4" /> Participant Join View
              </Link>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
                Sanctuary Live — Host Console
              </h1>
              <p className="text-slate-400">
                Create a new live church event or open an existing room with your Host PIN.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Create Event Card */}
            <form
              onSubmit={handleCreateEvent}
              className="lg:col-span-6 rounded-3xl border border-slate-800 bg-slate-900/85 p-6 space-y-4 shadow-xl"
            >
              <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-amber-400" />
                Create New Event
              </h2>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Room Code (4–6 chars)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={newCode}
                    onChange={(e) =>
                      setNewCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-extrabold tracking-widest text-amber-300 focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Host PIN (min 4 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Teams / Wings (comma-separated)
                </label>
                <input
                  type="text"
                  value={newTeams}
                  onChange={(e) => setNewTeams(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Pre-load Bilingual Quiz Bank (EN &amp; മലയാളം)
                </label>
                <select
                  value={newBankPreset}
                  onChange={(e) =>
                    setNewBankPreset(
                      e.target.value as 'none' | 'full22' | 'picture12' | 'harder10'
                    )
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="full22">Full 22-Question Quiz (Q1–Q12 Picture + Q13–Q22 Harder)</option>
                  <option value="picture12">Picture-Clue Rounds Only (Q1–Q12)</option>
                  <option value="harder10">Harder Scripture Challenge Only (Q13–Q22)</option>
                  <option value="none">Empty Event (Add Questions Manually)</option>
                </select>
              </div>

              {authError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-sm font-semibold text-rose-200">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={creating}
                className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-extrabold text-base hover:from-amber-400 hover:to-amber-300 disabled:opacity-60"
              >
                {creating ? 'Creating Event...' : 'Launch Event Dashboard'}
              </button>
            </form>

            {/* Existing Events */}
            <div className="lg:col-span-6 rounded-3xl border border-slate-800 bg-slate-900/85 p-6 space-y-4 shadow-xl">
              <h2 className="text-xl font-extrabold text-white">Existing Events</h2>
              {loadingEvents ? (
                <p className="text-sm text-slate-400">Loading events...</p>
              ) : recentEvents.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">
                  No events created yet. Create your first church event on the left!
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {recentEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => navigate(`/host/${ev.id}`)}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-950/70 hover:border-amber-400/50 p-4 flex items-center justify-between text-left transition-all"
                    >
                      <div>
                        <p className="font-bold text-white">{ev.title}</p>
                        <p className="text-xs text-slate-400">
                          Code: <span className="font-bold text-amber-300">{ev.code}</span> • Mode:{' '}
                          <span className="uppercase">{ev.current_mode}</span>
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <Footer className="pt-8" />
      </div>
    );
  }

  // 2. Host PIN Lock Screen when visiting /host/:eventId without PIN
  if (!verifiedPin) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlockEvent}
          className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-7 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">Host PIN Required</h1>
              <p className="text-xs text-slate-400">
                Enter the Host PIN to control this live church event.
              </p>
            </div>
          </div>

          <input
            type="password"
            autoFocus
            required
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter Host PIN (default 2027)"
            className="w-full min-h-[52px] rounded-2xl border border-slate-700 bg-slate-950 px-4 text-lg text-white focus:border-amber-400 focus:outline-none"
          />

          {authError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-sm font-semibold text-rose-200">
              {authError}
            </div>
          )}

          <div className="flex items-center gap-3">
            <Link
              to="/host"
              className="rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300"
            >
              Back
            </Link>
            <button
              type="submit"
              className="flex-1 min-h-[50px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold"
            >
              Unlock Host Controls
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center text-slate-300">
        Loading Host Console...
      </div>
    );
  }

  // 3. Fullscreen Big Screen Mode Toggle inside /host/:eventId
  if (bigScreenMode) {
    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-950/90 p-2 backdrop-blur shadow-2xl">
          <button
            type="button"
            onClick={() => void handleStartTimer()}
            className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-2 text-xs font-extrabold text-slate-950"
          >
            Start Timer
          </button>
          <button
            type="button"
            onClick={() => void handleRevealAnswer()}
            className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950"
          >
            Reveal
          </button>
          <button
            type="button"
            onClick={() => void handleNextQuestion()}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold text-white"
          >
            Next
          </button>
          <button
            type="button"
            onClick={() => setBigScreenMode(false)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200"
          >
            <Minimize2 className="h-3.5 w-3.5" /> Exit Big Screen
          </button>
        </div>

        <ProjectorStage
          event={event}
          participants={participants}
          currentQuestion={currentQuestion}
          activeResponses={activeResponses}
          submissions={submissions}
          onTimerExpire={handleRevealAnswer}
          fullscreen
        />
      </div>
    );
  }

  // 4. Full Host Dashboard
  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 pb-12">
      {/* Top MC Control Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#090e1a]/95 backdrop-blur px-4 py-3">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                to="/host"
                className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:text-white"
                title="All Events"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                {editingTitle ? (
                  <form onSubmit={(e) => void handleSaveTitle(e)} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      required
                      maxLength={80}
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      className="rounded-lg border border-amber-400/60 bg-slate-900 px-2.5 py-1 text-sm font-bold text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 p-1.5 text-slate-950"
                      title="Save event name"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTitle(false)}
                      className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
                      title="Cancel"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-extrabold text-white">{event.title}</h1>
                    <button
                      type="button"
                      onClick={() => {
                        setTitleDraft(event.title);
                        setEditingTitle(true);
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:text-amber-300 hover:bg-slate-800"
                      title="Edit Event Name"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <p className="text-xs text-slate-400">
                  Code: <span className="font-bold text-amber-300">{event.code}</span> •{' '}
                  <span className="tabular-nums">{participants.length}</span> players online
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportLeaderboardToCsv(event.title, event.code, participants)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>

              {confirmingReset ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-950/60 px-2.5 py-1.5">
                  <span className="text-xs font-bold text-rose-200">
                    Reset quiz &amp; all players?
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleResetQuiz()}
                    className="rounded-lg bg-rose-500 hover:bg-rose-400 px-2.5 py-1 text-xs font-extrabold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="rounded-lg border border-slate-700 px-2 py-1 text-xs font-bold text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:text-rose-300 px-3 py-2 text-xs font-bold text-slate-300"
                  title="Reset quiz, responses, and all participants"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Quiz
                </button>
              )}

              <button
                type="button"
                onClick={() => setBigScreenMode(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" /> Big Screen
              </button>

              <Link
                to={`/screen/${event.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Projector Tab
              </Link>

              <button
                type="button"
                onClick={() => {
                  clearStoredHostAuth();
                  setVerifiedPin(null);
                }}
                className="rounded-xl border border-slate-800 px-2.5 py-2 text-xs text-slate-400 hover:text-white"
                title="Lock Host Console"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Single MC Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-1">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => void handleModeSwitch(m.id)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all',
                    event.current_mode === m.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Live Action Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleNextQuestion()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-bold text-white"
              >
                Next Question
              </button>

              <button
                type="button"
                onClick={() => void handleStartTimer()}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs font-extrabold text-slate-950',
                  (event.current_mode === 'quiz' || event.current_mode === 'poll') &&
                    currentQuestion &&
                    event.round_state === 'waiting' &&
                    'ring-2 ring-emerald-300 animate-pulse'
                )}
              >
                <Play className="h-3.5 w-3.5" /> Start Timer
              </button>

              <button
                type="button"
                onClick={() => void handleRevealAnswer()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950"
              >
                <Eye className="h-3.5 w-3.5" /> Reveal Answer
              </button>

              <button
                type="button"
                onClick={() => void handleModeSwitch('results')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2 text-xs font-bold text-amber-300"
              >
                <Trophy className="h-3.5 w-3.5" /> Show Leaderboard
              </button>

              <button
                type="button"
                onClick={() =>
                  void updateEventState({ submissionsLocked: !event.submissions_locked })
                }
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold',
                  event.submissions_locked
                    ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                )}
              >
                {event.submissions_locked ? (
                  <>
                    <Lock className="h-3.5 w-3.5" /> Unlock Submissions
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5" /> Lock Submissions
                  </>
                )}
              </button>
            </div>
          </div>

          {statusToast && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200">
              {statusToast}
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 space-y-6">
        {/* Live Projector Stage Preview (auto-reveals winners on timer timeout) */}
        <ProjectorStage
          event={event}
          participants={participants}
          currentQuestion={currentQuestion}
          activeResponses={activeResponses}
          submissions={submissions}
          onTimerExpire={handleRevealAnswer}
        />

        {/* Management Grid: Question/Poll CRUD + Moderation & Blessings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <QuestionManager
            eventId={event.id}
            pin={verifiedPin}
            questions={questions}
            activeQuestionId={event.current_item_id}
            onQuestionsChanged={async () => {
              await refreshQuestions();
              await sendBroadcast({ type: 'questions_updated' });
            }}
            onLaunchQuestion={handleLaunchSpecificQuestion}
          />

          <ModerationQueue
            eventId={event.id}
            pin={verifiedPin}
            onDistributeBlessings={handleDistributeBlessings}
            distributing={distributing}
            blessingResultMsg={blessingMsg}
          />
        </div>
      </main>
      <Footer className="pt-8" />
    </div>
  );
}
