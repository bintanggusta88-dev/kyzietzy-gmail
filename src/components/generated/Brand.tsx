import { Link } from "react-router-dom";
import { EYE_IMAGE } from "@/lib/media";

interface BrandProps {
  to?: string;
  compact?: boolean;
  subtitle?: string;
}

export function Brand({ to = "/dashboard", compact = false, subtitle }: BrandProps) {
  return (
    <Link to={to} className="group inline-flex items-center gap-3" aria-label="KYZIETZY GMAIL">
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand/40 bg-ink-800 shadow-elevation-glow transition group-hover:border-brand/70">
        <img
          src={EYE_IMAGE}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold tracking-[0.18em] text-white">
            KYZIETZY
          </span>
          <span className="block truncate text-[11px] font-medium tracking-[0.3em] text-brand">
            GMAIL
          </span>
        </span>
      )}
      {compact && subtitle ? (
        <span className="truncate text-sm font-medium text-white/70">{subtitle}</span>
      ) : null}
    </Link>
  );
}
