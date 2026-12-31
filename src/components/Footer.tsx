import { cn } from '../lib/utils';

interface FooterProps {
  className?: string;
}

export function Footer({ className }: FooterProps) {
  return (
    <footer
      className={cn(
        'w-full text-center text-xs text-slate-400/90 py-4 px-4 select-none',
        className
      )}
    >
      Developed and designed by{' '}
      <span className="font-semibold text-amber-300/95">Kebin B Jacob</span>
    </footer>
  );
}
