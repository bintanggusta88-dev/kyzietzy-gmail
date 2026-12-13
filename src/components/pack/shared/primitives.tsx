import { type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type NavLink = { label: string; href: string };
export type Action = { label: string; href: string };

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
};

type MediaProps = {
  src: string;
  alt: string;
  className?: string;
  position?: string;
  priority?: boolean;
};

export function normalizeMotionDelay(delay = 0): number {
  if (typeof delay !== 'number' || !Number.isFinite(delay) || delay <= 0) return 0;
  const inSeconds = delay >= 2 ? delay / 1000 : delay;
  return Math.min(0.35, Math.round(inSeconds * 1000) / 1000);
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-[1320px] px-5 md:px-10', className)}>{children}</div>;
}

export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const safeDelay = normalizeMotionDelay(delay);
  return (
    <div
      data-mwg-reveal="shown"
      className={cn('mwg-reveal', className)}
      style={safeDelay ? ({ '--mwg-delay': `${safeDelay}s` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}

export function Enter({ children, className, delay = 0 }: RevealProps) {
  const safeDelay = normalizeMotionDelay(delay);
  return (
    <div
      className={cn('mwg-enter', className)}
      style={safeDelay ? ({ '--mwg-delay': `${safeDelay}s` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}

export function Media({ src, alt, className, position = 'center', priority = false }: MediaProps) {
  const trimmedSrc = typeof src === 'string' ? src.trim() : '';
  if (!trimmedSrc) return <div className={cn('relative h-full w-full bg-muted', className)} />;
  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-muted', className)}>
      <img
        src={trimmedSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="block h-full w-full object-cover"
        style={{ objectPosition: position }}
      />
    </div>
  );
}

export function HeroMedia({ src, alt, className, position = 'center' }: Omit<MediaProps, 'priority'>) {
  const trimmedSrc = typeof src === 'string' ? src.trim() : '';
  if (!trimmedSrc) return <div className={cn('relative h-full w-full bg-muted', className)} />;
  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-muted', className)}>
      <img
        src={trimmedSrc}
        alt={alt}
        loading="eager"
        decoding="async"
        className="mwg-hero-img block h-full w-full object-cover"
        style={{ objectPosition: position }}
      />
    </div>
  );
}
