import { useEffect, useState } from 'react';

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

  useEffect(() => {
    setExpiredTriggered(false);
  }, [startedAt, durationSec, isActive]);

  useEffect(() => {
    if (!isActive || !startedAt) {
      setRemainingMs(durationSec * 1000);
      return;
    }

    const startMs = new Date(startedAt).getTime();
    const totalMs = Math.max(1000, durationSec * 1000);

    const tick = () => {
      const elapsed = Date.now() - startMs;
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
