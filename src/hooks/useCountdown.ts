import { useEffect, useRef, useState } from 'react';

interface UseCountdownOptions {
  startedAt: string | null;
  durationSec: number;
  isActive: boolean;
  onExpire?: () => void;
}

export function useCountdown({
  startedAt,
  durationSec,
  isActive,
  onExpire,
}: UseCountdownOptions) {
  const [remainingMs, setRemainingMs] = useState<number>(durationSec * 1000);
  const [expiredTriggered, setExpiredTriggered] = useState(false);
  const anchorMsRef = useRef<number | null>(null);
  const prevStartedAtRef = useRef<string | null>(null);

  useEffect(() => {
    setExpiredTriggered(false);
    if (startedAt !== prevStartedAtRef.current) {
      prevStartedAtRef.current = startedAt;
      if (startedAt) {
        const serverStart = new Date(startedAt).getTime();
        const now = Date.now();
        // Compensate for mobile vs host/server clock skew (>5s difference)
        anchorMsRef.current = Math.abs(now - serverStart) > 5000 ? now : serverStart;
      } else {
        anchorMsRef.current = null;
      }
    }
  }, [startedAt, durationSec, isActive]);

  useEffect(() => {
    if (!isActive || !startedAt) {
      setRemainingMs(durationSec * 1000);
      return;
    }

    const startMs = anchorMsRef.current ?? new Date(startedAt).getTime();
    const totalMs = Math.max(1000, durationSec * 1000);

    const tick = () => {
      const elapsed = Math.max(0, Date.now() - startMs);
      const left = Math.max(0, totalMs - elapsed);
      setRemainingMs(left);
      if (left <= 0 && !expiredTriggered) {
        setExpiredTriggered(true);
        onExpire?.();
      }
    };

    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [startedAt, durationSec, isActive, expiredTriggered, onExpire]);

  const totalMs = Math.max(1000, durationSec * 1000);
  const progress = isActive && startedAt ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 1;
  const secondsLeft = Math.ceil(remainingMs / 1000);

  return {
    remainingMs,
    secondsLeft,
    progress,
    isExpired: isActive && Boolean(startedAt) && remainingMs <= 0,
  };
}
