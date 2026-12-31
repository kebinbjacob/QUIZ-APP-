export type EventMode = 'lobby' | 'quiz' | 'poll' | 'wall' | 'blessing' | 'results';
export type RoundState = 'waiting' | 'active' | 'revealed';
export type QuestionType = 'quiz' | 'poll';
export type SubmissionType = 'gratitude' | 'prayer' | 'blessing';

export interface EventRecord {
  id: string;
  code: string;
  title: string;
  current_mode: EventMode;
  current_item_id: string | null;
  round_state: RoundState;
  round_started_at: string | null;
  submissions_locked: boolean;
  teams: string[];
  created_at: string;
}

export interface ParticipantRecord {
  id: string;
  event_id: string;
  name: string;
  team: string | null;
  score: number;
  streak: number;
  assigned_blessing_id: string | null;
  joined_at: string;
}

export interface QuestionRecord {
  id: string;
  event_id: string;
  type: QuestionType;
  prompt: string;
  prompt_ml?: string | null;
  image_url: string | null;
  options: string[];
  options_ml?: string[] | null;
  correct_index: number | null;
  timer_sec: number;
  points: number;
  sort_order: number;
  reveal_note?: string | null;
  reveal_note_ml?: string | null;
  created_at?: string;
}

export interface ResponseRecord {
  id: string;
  event_id: string;
  question_id: string;
  participant_id: string;
  choice_index: number;
  response_ms: number;
  is_correct: boolean | null;
  points_awarded: number;
  created_at: string;
}

export interface SubmissionRecord {
  id: string;
  event_id: string;
  participant_id: string | null;
  type: SubmissionType;
  author_name: string | null;
  content: string;
  approved: boolean;
  created_at: string;
}

export interface StoredParticipantSession {
  session_id: string;
  event_id: string;
  event_code: string;
  name: string;
  team: string;
}

export interface BroadcastSyncPayload {
  type:
    | 'round_start'
    | 'round_reveal'
    | 'mode_change'
    | 'blessings_distributed'
    | 'questions_updated'
    | 'response_submitted'
    | 'submission_added'
    | 'quiz_reset';
  title?: string;
  mode?: EventMode;
  itemId?: string | null;
  roundState?: RoundState;
  roundStartedAt?: string | null;
  submissionsLocked?: boolean;
}
