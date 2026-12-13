import type { ReactNode } from "react";
import { BadgeCheck } from "lucide-react";

const AUTH_LOGO_VIDEO =
  "https://material-video.website.xin/5510196574051358/WSG20261213014502000001/72fce10d-1fa0-497b-b03f-5b488ee100c8.mp4";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <div className="kx-shell flex min-h-[100dvh] flex-col items-center justify-center px-5 py-10 sm:px-8">
      <div className="w-full max-w-md">
        <div className="mx-auto w-full max-w-[320px]">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-elevation-panel">
            <video
              src={AUTH_LOGO_VIDEO}
              aria-hidden="true"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="kx-rise mt-8 w-full">
          <div className="mb-4 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Resmi · Since 2026
            </span>
          </div>
          <div className="text-center">
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-white sm:text-[26px]">
              {title}
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-white/55">
              {description}
            </p>
          </div>
          <div className="mt-7">{children}</div>
          {footer ? <div className="mt-6 text-center text-sm text-white/50">{footer}</div> : null}
        </div>
      </div>
    </div>
  );
}
