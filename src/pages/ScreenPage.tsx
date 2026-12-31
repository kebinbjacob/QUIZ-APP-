import { useParams } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/supabase';
import { isDemoEventId, isDemoModeEnabled } from '../lib/demoAdapter';
import { useEventSync } from '../hooks/useEventSync';
import { SetupNotice } from '../components/SetupNotice';
import { ProjectorStage } from '../components/host/ProjectorStage';

export function ScreenPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const demoActive = isDemoEventId(eventId) && (isDemoModeEnabled() || !isSupabaseConfigured);

  const {
    event,
    participants,
    currentQuestion,
    activeResponses,
    submissions,
    loading,
    error,
    setEvent,
  } = useEventSync({
    eventId: eventId || null,
  });

  if (!isSupabaseConfigured && !demoActive) {
    return <SetupNotice />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090e1a] flex items-center justify-center text-slate-300 text-lg font-semibold">
        Connecting Projector Screen...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-[#090e1a] flex items-center justify-center text-rose-300 p-6 text-center">
        {error || 'Event screen not found.'}
      </div>
    );
  }

  // Fallback local reveal state on standalone projector screen if timer hits 0 before host broadcast arrives
  const handleLocalTimeout = () => {
    setEvent((prev) => (prev && prev.round_state === 'active' ? { ...prev, round_state: 'revealed' } : prev));
  };

  return (
    <ProjectorStage
      event={event}
      participants={participants}
      currentQuestion={currentQuestion}
      activeResponses={activeResponses}
      submissions={submissions}
      onTimerExpire={handleLocalTimeout}
      fullscreen
    />
  );
}
