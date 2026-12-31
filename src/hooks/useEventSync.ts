import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type {
  BroadcastSyncPayload,
  EventRecord,
  ParticipantRecord,
  QuestionRecord,
  ResponseRecord,
  SubmissionRecord,
} from '../types/database';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface UseEventSyncOptions {
  eventId: string | null;
  participantId?: string | null;
}

export function useEventSync({ eventId, participantId }: UseEventSyncOptions) {
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(eventId));
  const [error, setError] = useState<string | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);

  const fetchAll = useCallback(async () => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [evRes, partRes, qRes, respRes, subRes] = await Promise.all([
        supabase.from('events').select('*').eq('id', eventId).single(),
        supabase
          .from('participants')
          .select('*')
          .eq('event_id', eventId)
          .order('score', { ascending: false })
          .order('joined_at', { ascending: true }),
        supabase
          .from('questions')
          .select('*')
          .eq('event_id', eventId)
          .order('sort_order', { ascending: true }),
        supabase.from('responses').select('*').eq('event_id', eventId),
        supabase
          .from('submissions')
          .select('*')
          .eq('event_id', eventId)
          .eq('approved', true)
          .order('created_at', { ascending: false }),
      ]);

      if (evRes.error) throw evRes.error;
      setEvent(evRes.data as EventRecord);
      setParticipants((partRes.data as ParticipantRecord[]) || []);
      setQuestions((qRes.data as QuestionRecord[]) || []);
      setResponses((respRes.data as ResponseRecord[]) || []);
      setSubmissions((subRes.data as SubmissionRecord[]) || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load event data';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const fetchEventOnly = useCallback(async () => {
    if (!eventId) return;
    const { data } = await supabase.from('events').select('*').eq('id', eventId).maybeSingle();
    if (data) setEvent(data as EventRecord);
  }, [eventId]);

  const fetchQuestions = useCallback(async () => {
    if (!eventId) return;
    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('event_id', eventId)
      .order('sort_order', { ascending: true });
    if (data) setQuestions(data as QuestionRecord[]);
  }, [eventId]);

  const fetchParticipants = useCallback(async () => {
    if (!eventId) return;
    const { data } = await supabase
      .from('participants')
      .select('*')
      .eq('event_id', eventId)
      .order('score', { ascending: false })
      .order('joined_at', { ascending: true });
    if (data) setParticipants(data as ParticipantRecord[]);
  }, [eventId]);

  const fetchResponses = useCallback(async () => {
    if (!eventId) return;
    const { data } = await supabase.from('responses').select('*').eq('event_id', eventId);
    if (data) setResponses(data as ResponseRecord[]);
  }, [eventId]);

  const fetchApprovedSubmissions = useCallback(async () => {
    if (!eventId) return;
    const { data } = await supabase
      .from('submissions')
      .select('*')
      .eq('event_id', eventId)
      .eq('approved', true)
      .order('created_at', { ascending: false });
    if (data) setSubmissions(data as SubmissionRecord[]);
  }, [eventId]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // If the host switches to a newly added question not yet in local cache, fetch questions immediately
  useEffect(() => {
    if (!event?.current_item_id) return;
    if (!questions.some((q) => q.id === event.current_item_id)) {
      void fetchQuestions();
    }
  }, [event?.current_item_id, questions, fetchQuestions]);

  // Lightweight fallback sync for church Wi-Fi drops / mobile sleep / Realtime delays
  useEffect(() => {
    if (!eventId) return;

    const syncLiveState = () => {
      void Promise.all([
        fetchEventOnly(),
        fetchResponses(),
        fetchParticipants(),
        fetchApprovedSubmissions(),
      ]);
    };

    const interval = setInterval(syncLiveState, 2500);
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncLiveState();
        void fetchQuestions();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [
    eventId,
    fetchEventOnly,
    fetchResponses,
    fetchParticipants,
    fetchApprovedSubmissions,
    fetchQuestions,
  ]);

  useEffect(() => {
    if (!eventId) return;

    const channel = supabase
      .channel(`event-sync:${eventId}`, {
        config: {
          broadcast: { self: false },
        },
      })
      // 1. Instant Broadcast channel for low-latency live triggers
      .on('broadcast', { event: 'sync' }, ({ payload }) => {
        const msg = payload as BroadcastSyncPayload;
        if (msg.type === 'round_start') {
          setEvent((prev) =>
            prev
              ? {
                  ...prev,
                  current_mode: msg.mode ?? prev.current_mode,
                  current_item_id: msg.itemId !== undefined ? msg.itemId : prev.current_item_id,
                  round_state: 'active',
                  round_started_at: msg.roundStartedAt ?? new Date().toISOString(),
                }
              : prev
          );
        } else if (msg.type === 'round_reveal') {
          setEvent((prev) =>
            prev
              ? {
                  ...prev,
                  current_mode: msg.mode ?? prev.current_mode,
                  current_item_id: msg.itemId !== undefined ? msg.itemId : prev.current_item_id,
                  round_state: 'revealed',
                }
              : prev
          );
          void fetchResponses();
          void fetchParticipants();
        } else if (msg.type === 'mode_change') {
          setEvent((prev) =>
            prev
              ? {
                  ...prev,
                  title: msg.title ?? prev.title,
                  current_mode: msg.mode ?? prev.current_mode,
                  current_item_id: msg.itemId !== undefined ? msg.itemId : prev.current_item_id,
                  round_state: msg.roundState ?? prev.round_state,
                  round_started_at:
                    msg.roundStartedAt !== undefined ? msg.roundStartedAt : prev.round_started_at,
                  submissions_locked:
                    msg.submissionsLocked !== undefined
                      ? msg.submissionsLocked
                      : prev.submissions_locked,
                }
              : prev
          );
        } else if (msg.type === 'quiz_reset') {
          setResponses([]);
          setParticipants([]);
          setEvent((prev) =>
            prev
              ? {
                  ...prev,
                  current_mode: 'lobby',
                  round_state: 'waiting',
                  round_started_at: null,
                  submissions_locked: false,
                }
              : prev
          );
          window.dispatchEvent(new CustomEvent('sanctuary-quiz-reset'));
        } else if (msg.type === 'blessings_distributed') {
          void fetchParticipants();
          void fetchApprovedSubmissions();
        } else if (msg.type === 'questions_updated') {
          void fetchQuestions();
        } else if (msg.type === 'response_submitted') {
          void fetchResponses();
          void fetchParticipants();
        } else if (msg.type === 'submission_added') {
          void fetchApprovedSubmissions();
          window.dispatchEvent(new CustomEvent('sanctuary-submission-added'));
        }
      })
      // 2. Postgres Changes on events
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events', filter: `id=eq.${eventId}` },
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            setEvent(payload.new as EventRecord);
          }
        }
      )
      // 3. Postgres Changes on questions
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'questions', filter: `event_id=eq.${eventId}` },
        () => {
          void fetchQuestions();
        }
      )
      // 4. Postgres Changes on participants
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants', filter: `event_id=eq.${eventId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const added = payload.new as ParticipantRecord;
            setParticipants((prev) => {
              if (prev.some((p) => p.id === added.id)) return prev;
              return [...prev, added].sort((a, b) => b.score - a.score);
            });
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as ParticipantRecord;
            setParticipants((prev) =>
              prev
                .map((p) => (p.id === updated.id ? updated : p))
                .sort((a, b) => b.score - a.score)
            );
          } else if (payload.eventType === 'DELETE') {
            const removed = payload.old as { id: string };
            setParticipants((prev) => prev.filter((p) => p.id !== removed.id));
            if (participantId && removed.id === participantId) {
              window.dispatchEvent(new CustomEvent('sanctuary-quiz-reset'));
            }
          }
        }
      )
      // 5. Postgres Changes on responses
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'responses', filter: `event_id=eq.${eventId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const added = payload.new as ResponseRecord;
            setResponses((prev) => {
              if (prev.some((r) => r.id === added.id)) return prev;
              return [...prev, added];
            });
          } else if (payload.eventType === 'DELETE') {
            const removed = payload.old as { id?: string };
            if (removed.id) {
              setResponses((prev) => prev.filter((r) => r.id !== removed.id));
            } else {
              setResponses([]);
            }
          }
        }
      )
      // 6. Postgres Changes on submissions (approved wall & blessings)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'submissions', filter: `event_id=eq.${eventId}` },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as SubmissionRecord;
            setSubmissions((prev) => {
              const filtered = prev.filter((s) => s.id !== row.id);
              if (!row.approved) return filtered;
              return [row, ...filtered].sort(
                (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              );
            });
          } else if (payload.eventType === 'DELETE') {
            const removed = payload.old as { id: string };
            setSubmissions((prev) => prev.filter((s) => s.id !== removed.id));
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [
    eventId,
    participantId,
    fetchApprovedSubmissions,
    fetchParticipants,
    fetchQuestions,
    fetchResponses,
  ]);

  const sendBroadcast = useCallback(async (payload: BroadcastSyncPayload) => {
    if (!channelRef.current) return;
    await channelRef.current.send({
      type: 'broadcast',
      event: 'sync',
      payload,
    });
  }, []);

  const currentQuestion =
    questions.find((q) => q.id === event?.current_item_id) || null;

  const currentParticipant =
    participants.find((p) => p.id === participantId) || null;

  const activeResponses = currentQuestion
    ? responses.filter((r) => r.question_id === currentQuestion.id)
    : [];

  return {
    event,
    participants,
    questions,
    responses,
    activeResponses,
    submissions,
    currentQuestion,
    currentParticipant,
    loading,
    error,
    setEvent,
    setQuestions,
    setResponses,
    setSubmissions,
    refreshAll: fetchAll,
    refreshQuestions: fetchQuestions,
    refreshParticipants: fetchParticipants,
    refreshResponses: fetchResponses,
    sendBroadcast,
  };
}
