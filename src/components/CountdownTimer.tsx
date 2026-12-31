import { Clock } from 'lucide-react';
import { cn } from '../lib/utils';

interface CountdownTimerProps {
  secondsLeft: number;
  progress: number;
  isActive: boolean;
  size?: 'sm' | 'lg';
}

export function CountdownTimer({
  secondsLeft,
  progress,
  isActive,
  size = 'sm',
}: CountdownTimerProps) {
  const isUrgent = isActive && secondsLeft <= 5;

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between">
        <div
          className={cn(
            'inline-flex items-center gap-2 font-bold tabular-nums',
            size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg',
            isUrgent ? 'text-rose-400 animate-pulse' : 'text-amber-400'
          )}
        >
          <Clock className={size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'} />
          <span>{isActive ? `${secondsLeft}s` : 'Ready'}</span>
        </div>
        <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          {isActive ? (secondsLeft === 0 ? 'Time Up' : 'Live Timer') : 'Waiting for Host'}
        </span>
      </div>
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-slate-800/90 border border-slate-700/80',
          size === 'lg' ? 'h-4' : 'h-3'
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-100 ease-linear',
            isUrgent
              ? 'bg-gradient-to-r from-rose-500 to-orange-500'
              : 'bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400'
          )}
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  );
}
