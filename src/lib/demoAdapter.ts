import { DEMO_QUESTIONS, DEMO_SUBMISSIONS } from './demoSeed';
import { generateUuid } from './utils';
import type {
  EventMode,
  EventRecord,
  ParticipantRecord,
  QuestionRecord,
  ResponseRecord,
  SubmissionRecord,
} from '../types/database';

export const DEMO_EVENT_ID = 'demo-event-1';
export const DEMO_EVENT_CODE = 'HOPE';
const DEMO_STORAGE_KEY = 'sanctuary_demo_state_v1';
const DEMO_CHANNEL_NAME = 'sanctuary_demo_sync_v1';

export interface DemoState {
  event: EventRecord;
  participants: ParticipantRecord[];
  questions: QuestionRecord[];
  responses: ResponseRecord[];
  submissions: SubmissionRecord[];
}

export function isDemoEventId(eventId: string | null | undefined): boolean {
  return eventId === DEMO_EVENT_ID;
}

export function isDemoModeEnabled(): boolean {
  try {
    return localStorage.getItem('sanctuary_demo_enabled') === '1';
  } catch {
    return false;
  }
}

export function setDemoModeEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem('sanctuary_demo_enabled', '1');
    } else {
      localStorage.removeItem('sanctuary_demo_enabled');
    }
  } catch {
    // ignore
  }
}

function createInitialDemoState(): DemoState {
  const now = Date.now();
  const questions: QuestionRecord[] = DEMO_QUESTIONS.map((q, idx) => ({
    id: `demo-q-${idx + 1}`,
    event_id: DEMO_EVENT_ID,
    type: q.type,
    prompt: q.prompt,
    image_url: null,
    options: q.options,
    correct_index: q.correct_index,
    timer_sec: q.timer_sec,
    points: q.points,
    sort_order: idx,
    created_at: new Date(now - 600000).toISOString(),
  }));

  const samplePlayers: Array<{ name: string; team: string; score: number; streak: number }> = [
    { name: 'Grace Mathew', team: 'Youth', score: 3840, streak: 4 },
    { name: 'Sarah & Mark', team: 'Family', score: 3520, streak: 3 },
    { name: 'Noah Abraham', team: 'Left Wing', score: 3290, streak: 3 },
    { name: 'Hannah Joseph', team: 'Right Wing', score: 2910, streak: 2 },
    { name: 'Caleb Thomas', team: 'Youth', score: 2640, streak: 2 },
    { name: 'Miriam David', team: 'Left Wing', score: 2180, streak: 1 },
    { name: 'Joshua Peter', team: 'Right Wing', score: 1920, streak: 1 },
    { name: 'Samuel & Ruth', team: 'Family', score: 1750, streak: 0 },
    { name: 'Lydia George', team: 'Right Wing', score: 1480, streak: 1 },
    { name: 'Pastor Daniel', team: 'Left Wing', score: 960, streak: 0 },
  ];

  const participants: ParticipantRecord[] = samplePlayers.map((p, idx) => ({
    id: `demo-p-${idx + 1}`,
    event_id: DEMO_EVENT_ID,
    name: p.name,
    team: p.team,
    score: p.score,
    streak: p.streak,
    assigned_blessing_id: null,
    joined_at: new Date(now - (300000 - idx * 10000)).toISOString(),
  }));

  // Seed responses for the first quiz question and first poll so Host/Projector views look rich immediately
  const firstQuiz = questions[0];
  const quizResponses: ResponseRecord[] = participants.map((p, idx) => {
    const isCorrect = idx < 7; // 7 right-answer winners
    const choiceIndex = isCorrect ? (firstQuiz.correct_index ?? 0) : ((idx % 3) + 1);
    const responseMs = 1400 + idx * 950;
    return {
      id: `demo-r-q1-${idx + 1}`,
      event_id: DEMO_EVENT_ID,
      question_id: firstQuiz.id,
      participant_id: p.id,
      choice_index: choiceIndex,
      response_ms: responseMs,
      is_correct: isCorrect,
      points_awarded: isCorrect ? Math.max(500, 1000 - idx * 45) : 0,
      created_at: new Date(now - 60000 + responseMs).toISOString(),
    };
  });

  const firstPoll = questions.find((q) => q.type === 'poll');
  const pollResponses: ResponseRecord[] = firstPoll
    ? participants.map((p, idx) => ({
        id: `demo-r-poll1-${idx + 1}`,
        event_id: DEMO_EVENT_ID,
        question_id: firstPoll.id,
        participant_id: p.id,
        choice_index: [0, 1, 1, 3, 0, 2, 1, 3, 1, 0][idx % 10],
        response_ms: 2100 + idx * 400,
        is_correct: null,
        points_awarded: 0,
        created_at: new Date(now - 30000).toISOString(),
      }))
    : [];

  const submissions: SubmissionRecord[] = [
    ...DEMO_SUBMISSIONS.map((s, idx) => ({
      id: `demo-s-${idx + 1}`,
      event_id: DEMO_EVENT_ID,
      participant_id: `demo-p-${(idx % participants.length) + 1}`,
      type: s.type,
      author_name: s.author_name,
      content: s.content,
      approved: true,
      created_at: new Date(now - (120000 - idx * 5000)).toISOString(),
    })),
    {
      id: 'demo-s-pending-1',
      event_id: DEMO_EVENT_ID,
      participant_id: 'demo-p-3',
      type: 'prayer',
      author_name: 'Noah Abraham',
      content: 'Praying for safe travels for our youth mission team next month!',
      approved: false,
      created_at: new Date(now - 10000).toISOString(),
    },
  ];

  const event: EventRecord = {
    id: DEMO_EVENT_ID,
    code: DEMO_EVENT_CODE,
    title: 'Watchnight Celebration 2027',
    current_mode: 'lobby',
    current_item_id: firstQuiz.id,
    round_state: 'waiting',
    round_started_at: null,
    submissions_locked: false,
    teams: ['Left Wing', 'Right Wing', 'Youth', 'Family'],
    created_at: new Date(now - 900000).toISOString(),
  };

  return {
    event,
    participants,
    questions,
    responses: [...quizResponses, ...pollResponses],
    submissions,
  };
}

export function getDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoState;
    }
  } catch {
    // fallback
  }
  const initial = createInitialDemoState();
  saveDemoState(initial);
  return initial;
}

export function saveDemoState(state: DemoState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  try {
    const ch = new BroadcastChannel(DEMO_CHANNEL_NAME);
    ch.postMessage({ type: 'state_updated', state });
    ch.close();
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('sanctuary-demo-updated', { detail: state }));
}

export function resetDemoState(): DemoState {
  const initial = createInitialDemoState();
  saveDemoState(initial);
  return initial;
}

export function subscribeDemoState(cb: (state: DemoState) => void): () => void {
  let ch: BroadcastChannel | null = null;
  try {
    ch = new BroadcastChannel(DEMO_CHANNEL_NAME);
    ch.onmessage = (ev) => {
      if (ev.data?.state) cb(ev.data.state as DemoState);
    };
  } catch {
    // ignore
  }

  const onLocal = (ev: Event) => {
    const custom = ev as CustomEvent<DemoState>;
    if (custom.detail) cb(custom.detail);
  };
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === DEMO_STORAGE_KEY && ev.newValue) {
      try {
        cb(JSON.parse(ev.newValue) as DemoState);
      } catch {
        // ignore
      }
    }
  };

  window.addEventListener('sanctuary-demo-updated', onLocal);
  window.addEventListener('storage', onStorage);

  return () => {
    ch?.close();
    window.removeEventListener('sanctuary-demo-updated', onLocal);
    window.removeEventListener('storage', onStorage);
  };
}

export function demoJoinParticipant(name: string, team: string, existingId?: string): ParticipantRecord {
  const state = getDemoState();
  const id = existingId || generateUuid();
  const existing = state.participants.find((p) => p.id === id);
  if (existing) return existing;

  const created: ParticipantRecord = {
    id,
    event_id: DEMO_EVENT_ID,
    name,
    team: team || null,
    score: 0,
    streak: 0,
    assigned_blessing_id: null,
    joined_at: new Date().toISOString(),
  };
  state.participants = [created, ...state.participants];
  saveDemoState(state);
  return created;
}

export function demoUpdateEvent(params: {
  mode?: EventMode;
  itemId?: string | null;
  roundState?: 'waiting' | 'active' | 'revealed';
  roundStartedAt?: string | null;
  submissionsLocked?: boolean;
  clearItem?: boolean;
  clearStartedAt?: boolean;
}): EventRecord {
  const state = getDemoState();
  const ev = { ...state.event };
  if (params.mode) ev.current_mode = params.mode;
  if (params.clearItem) ev.current_item_id = null;
  else if (params.itemId !== undefined) ev.current_item_id = params.itemId;
  if (params.roundState) ev.round_state = params.roundState;
  if (params.clearStartedAt) ev.round_started_at = null;
  else if (params.roundStartedAt !== undefined) ev.round_started_at = params.roundStartedAt;
  if (params.submissionsLocked !== undefined) ev.submissions_locked = params.submissionsLocked;
  state.event = ev;
  saveDemoState(state);
  return ev;
}

export function demoSubmitResponse(
  questionId: string,
  participantId: string,
  choiceIndex: number,
  responseMs: number
): ResponseRecord {
  const state = getDemoState();
  const existing = state.responses.find(
    (r) => r.question_id === questionId && r.participant_id === participantId
  );
  if (existing) return existing;

  const q = state.questions.find((item) => item.id === questionId);
  if (!q) throw new Error('Question not found');

  let isCorrect: boolean | null = null;
  let pointsAwarded = 0;

  if (q.type === 'quiz') {
    isCorrect = choiceIndex === q.correct_index;
    const pIdx = state.participants.findIndex((p) => p.id === participantId);
    if (isCorrect) {
      const timerMs = Math.max(1000, q.timer_sec * 1000);
      const ratio = Math.min(Math.max(responseMs, 0), timerMs) / timerMs;
      const base = q.points || 1000;
      const speedPts = Math.max(Math.round(base * 0.5), Math.round(base * (1 - ratio * 0.5)));
      const newStreak = (pIdx >= 0 ? state.participants[pIdx].streak : 0) + 1;
      pointsAwarded = speedPts + Math.min(Math.max(newStreak - 1, 0), 5) * 50;
      if (pIdx >= 0) {
        state.participants[pIdx] = {
          ...state.participants[pIdx],
          score: state.participants[pIdx].score + pointsAwarded,
          streak: newStreak,
        };
      }
    } else if (pIdx >= 0) {
      state.participants[pIdx] = { ...state.participants[pIdx], streak: 0 };
    }
  }

  const resp: ResponseRecord = {
    id: generateUuid(),
    event_id: DEMO_EVENT_ID,
    question_id: questionId,
    participant_id: participantId,
    choice_index: choiceIndex,
    response_ms: responseMs,
    is_correct: isCorrect,
    points_awarded: pointsAwarded,
    created_at: new Date().toISOString(),
  };

  state.responses = [...state.responses, resp];
  saveDemoState(state);
  return resp;
}

export function demoAddSubmission(sub: {
  participantId: string;
  type: 'gratitude' | 'prayer' | 'blessing';
  authorName: string | null;
  content: string;
}): SubmissionRecord {
  const state = getDemoState();
  const created: SubmissionRecord = {
    id: generateUuid(),
    event_id: DEMO_EVENT_ID,
    participant_id: sub.participantId,
    type: sub.type,
    author_name: sub.authorName,
    content: sub.content,
    approved: false,
    created_at: new Date().toISOString(),
  };
  state.submissions = [created, ...state.submissions];
  saveDemoState(state);
  return created;
}

export function demoDistributeBlessings(): number {
  const state = getDemoState();
  const approvedBlessings = state.submissions.filter(
    (s) => s.type === 'blessing' && s.approved
  );
  if (approvedBlessings.length === 0) {
    throw new Error('No approved blessings available');
  }
  state.participants = state.participants.map((p, idx) => {
    const candidates = approvedBlessings.filter((b) => b.participant_id !== p.id);
    const pool = candidates.length > 0 ? candidates : approvedBlessings;
    const chosen = pool[idx % pool.length];
    return { ...p, assigned_blessing_id: chosen.id };
  });
  saveDemoState(state);
  return state.participants.length;
}
