import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Languages,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getDemoState, isDemoEventId, saveDemoState } from '../../lib/demoAdapter';
import { BILINGUAL_BIBLE_QUIZ, importBilingualQuizToEvent } from '../../lib/bilingualBibleQuiz';
import { cn, generateUuid, OPTION_LETTERS } from '../../lib/utils';
import type { QuestionRecord, QuestionType } from '../../types/database';

interface QuestionManagerProps {
  eventId: string;
  pin: string;
  questions: QuestionRecord[];
  activeQuestionId: string | null;
  onQuestionsChanged: () => Promise<void>;
  onLaunchQuestion: (q: QuestionRecord) => Promise<void>;
}

interface QuestionDraft {
  id: string | null;
  type: QuestionType;
  prompt: string;
  image_url: string;
  options: string[];
  correct_index: number;
  timer_sec: number;
  points: number;
}

const EMPTY_DRAFT: QuestionDraft = {
  id: null,
  type: 'quiz',
  prompt: '',
  image_url: '',
  options: ['', '', '', ''],
  correct_index: 0,
  timer_sec: 20,
  points: 1000,
};

export function QuestionManager({
  eventId,
  pin,
  questions,
  activeQuestionId,
  onQuestionsChanged,
  onLaunchQuestion,
}: QuestionManagerProps) {
  const [filter, setFilter] = useState<'all' | QuestionType>('all');
  const [editing, setEditing] = useState<QuestionDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [importingBilingual, setImportingBilingual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImportBilingual = async () => {
    setImportingBilingual(true);
    setError(null);
    try {
      if (isDemoEventId(eventId)) {
        const state = getDemoState();
        const existingLen = state.questions.length;
        const added: QuestionRecord[] = BILINGUAL_BIBLE_QUIZ.map((q, idx) => ({
          id: generateUuid(),
          event_id: eventId,
          type: 'quiz',
          prompt: q.prompt,
          prompt_ml: q.prompt_ml,
          image_url: q.image_url,
          options: q.options,
          options_ml: q.options_ml,
          correct_index: q.correct_index,
          timer_sec: q.timer_sec,
          points: q.points,
          sort_order: existingLen + idx,
          reveal_note: q.reveal_note,
          reveal_note_ml: q.reveal_note_ml,
        }));
        state.questions = [...state.questions, ...added];
        saveDemoState(state);
        await onQuestionsChanged();
        return;
      }
      await importBilingualQuizToEvent(eventId, pin, questions.length);
      await onQuestionsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import bilingual quiz.');
    } finally {
      setImportingBilingual(false);
    }
  };

  const visibleQuestions = questions.filter((q) =>
    filter === 'all' ? true : q.type === filter
  );

  const startNew = (type: QuestionType) => {
    setError(null);
    setEditing({
      ...EMPTY_DRAFT,
      type,
      options: ['', '', '', ''],
    });
  };

  const startEdit = (q: QuestionRecord) => {
    setError(null);
    const padded = [...q.options];
    while (padded.length < 4) padded.push('');
    setEditing({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      image_url: q.image_url || '',
      options: padded.slice(0, 4),
      correct_index: q.correct_index ?? 0,
      timer_sec: q.timer_sec,
      points: q.points || 1000,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanOptions = editing.options.map((o) => o.trim()).filter(Boolean);
    if (!editing.prompt.trim()) {
      setError('Please enter a question or poll prompt.');
      return;
    }
    if (cleanOptions.length < 2) {
      setError('Please provide at least 2 options.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const existingOrder = editing.id
        ? questions.find((q) => q.id === editing.id)?.sort_order ?? questions.length
        : questions.length;

      if (isDemoEventId(eventId)) {
        const state = getDemoState();
        const item: QuestionRecord = {
          id: editing.id || generateUuid(),
          event_id: eventId,
          type: editing.type,
          prompt: editing.prompt.trim(),
          image_url: editing.image_url.trim() || null,
          options: cleanOptions,
          correct_index:
            editing.type === 'poll'
              ? null
              : Math.min(editing.correct_index, cleanOptions.length - 1),
          timer_sec: editing.timer_sec,
          points: editing.points,
          sort_order: existingOrder,
        };
        if (editing.id) {
          state.questions = state.questions.map((q) => (q.id === item.id ? item : q));
        } else {
          state.questions = [...state.questions, item];
        }
        saveDemoState(state);
        setEditing(null);
        await onQuestionsChanged();
        return;
      }

      const { error: rpcErr } = await supabase.rpc('host_upsert_question', {
        p_event_id: eventId,
        p_pin: pin,
        p_id: editing.id,
        p_type: editing.type,
        p_prompt: editing.prompt.trim(),
        p_image_url: editing.image_url.trim() || null,
        p_options: cleanOptions,
        p_correct_index:
          editing.type === 'poll'
            ? null
            : Math.min(editing.correct_index, cleanOptions.length - 1),
        p_timer_sec: editing.timer_sec,
        p_points: editing.points,
        p_sort_order: existingOrder,
      });
      if (rpcErr) throw rpcErr;

      setEditing(null);
      await onQuestionsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (isDemoEventId(eventId)) {
      const state = getDemoState();
      state.questions = state.questions.filter((q) => q.id !== id);
      saveDemoState(state);
      await onQuestionsChanged();
      return;
    }
    const { error: delErr } = await supabase.rpc('host_delete_question', {
      p_event_id: eventId,
      p_pin: pin,
      p_question_id: id,
    });
    if (!delErr) {
      await onQuestionsChanged();
    }
  };

  const handleMove = async (indexInFullList: number, direction: -1 | 1) => {
    const targetIdx = indexInFullList + direction;
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const reordered = [...questions];
    const [moved] = reordered.splice(indexInFullList, 1);
    reordered.splice(targetIdx, 0, moved);

    if (isDemoEventId(eventId)) {
      const state = getDemoState();
      state.questions = reordered.map((q, idx) => ({ ...q, sort_order: idx }));
      saveDemoState(state);
      await onQuestionsChanged();
      return;
    }

    const { error: moveErr } = await supabase.rpc('host_reorder_questions', {
      p_event_id: eventId,
      p_pin: pin,
      p_ordered_ids: reordered.map((q) => q.id),
    });
    if (!moveErr) {
      await onQuestionsChanged();
    }
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-white">Questions &amp; Polls</h3>
          <p className="text-xs text-slate-400">
            Add, edit, reorder, or launch any trivia question or poll live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={importingBilingual}
            onClick={() => void handleImportBilingual()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 px-3 py-2 text-xs font-extrabold text-sky-200 disabled:opacity-50"
          >
            <Languages className="h-4 w-4" />
            {importingBilingual ? 'Importing...' : '+12 EN/ML Bible Quiz'}
          </button>
          <button
            type="button"
            onClick={() => startNew('quiz')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Add Quiz
          </button>
          <button
            type="button"
            onClick={() => startNew('poll')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-2 text-xs font-extrabold text-slate-950"
          >
            <Plus className="h-4 w-4" /> Add Poll
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {(['all', 'quiz', 'poll'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              'rounded-xl px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors',
              filter === tab
                ? 'bg-slate-700 text-white'
                : 'bg-slate-950/60 text-slate-400 hover:text-slate-200'
            )}
          >
            {tab === 'all'
              ? `All (${questions.length})`
              : tab === 'quiz'
                ? `Quiz (${questions.filter((q) => q.type === 'quiz').length})`
                : `Polls (${questions.filter((q) => q.type === 'poll').length})`}
          </button>
        ))}
      </div>

      {/* Editor Modal / Inline Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-amber-400/40 bg-slate-950/90 p-4 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-amber-300 text-sm uppercase tracking-wider">
              {editing.id ? 'Edit' : 'New'} {editing.type === 'quiz' ? 'Trivia Question' : 'Poll'}
            </h4>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">
              Prompt <span className="text-slate-400 font-normal">(English / മലയാളം)</span>
            </label>
            <textarea
              rows={2}
              value={editing.prompt}
              onChange={(e) => setEditing({ ...editing, prompt: e.target.value })}
              placeholder="Enter question or poll prompt in English or മലയാളം..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm leading-relaxed text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300">Timer (sec)</label>
              <input
                type="number"
                min={5}
                max={120}
                value={editing.timer_sec}
                onChange={(e) =>
                  setEditing({ ...editing, timer_sec: Number(e.target.value) || 20 })
                }
                className="w-full mt-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
            {editing.type === 'quiz' && (
              <div>
                <label className="text-xs font-semibold text-slate-300">Base Points</label>
                <input
                  type="number"
                  min={100}
                  step={100}
                  max={5000}
                  value={editing.points}
                  onChange={(e) =>
                    setEditing({ ...editing, points: Number(e.target.value) || 1000 })
                  }
                  className="w-full mt-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </div>
            )}
            <div className={editing.type === 'poll' ? 'sm:col-span-2' : ''}>
              <label className="text-xs font-semibold text-slate-300">
                Image URL <span className="text-slate-500">(optional)</span>
              </label>
              <input
                type="url"
                value={editing.image_url}
                onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                placeholder="https://..."
                className="w-full mt-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">
              Options {editing.type === 'quiz' && '(select correct answer radio)'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {editing.options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  {editing.type === 'quiz' && (
                    <input
                      type="radio"
                      name="correct_option"
                      checked={editing.correct_index === idx}
                      onChange={() => setEditing({ ...editing, correct_index: idx })}
                      className="h-4 w-4 accent-emerald-400"
                    />
                  )}
                  <span className="text-xs font-extrabold text-slate-400 w-4">
                    {OPTION_LETTERS[idx]}
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...editing.options];
                      next[idx] = e.target.value;
                      setEditing({ ...editing, options: next });
                    }}
                    placeholder={`Option ${OPTION_LETTERS[idx]}`}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-300">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
            >
              <Check className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Item'}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {visibleQuestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
            No questions or polls yet. Add one above or click &ldquo;Load Demo Data&rdquo;!
          </div>
        ) : (
          visibleQuestions.map((q) => {
            const fullIdx = questions.findIndex((item) => item.id === q.id);
            const isActive = q.id === activeQuestionId;

            return (
              <div
                key={q.id}
                className={cn(
                  'rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors',
                  isActive
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                )}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider',
                        q.type === 'quiz'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      )}
                    >
                      {q.type}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {q.timer_sec}s {q.type === 'quiz' ? `• ${q.points} pts` : ''}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-extrabold uppercase text-emerald-400">
                        ● Live Selected
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-100 line-clamp-2">{q.prompt}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="Select & Cue Live"
                    onClick={() => void onLaunchQuestion(q)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-bold text-emerald-300"
                  >
                    <Play className="h-3.5 w-3.5" /> Cue
                  </button>
                  <button
                    type="button"
                    title="Move Up"
                    disabled={fullIdx <= 0}
                    onClick={() => void handleMove(fullIdx, -1)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Move Down"
                    disabled={fullIdx >= questions.length - 1}
                    onClick={() => void handleMove(fullIdx, 1)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Edit"
                    onClick={() => startEdit(q)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => void handleDelete(q.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
