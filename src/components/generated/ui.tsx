import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white hover:bg-brand-soft border border-brand/60 shadow-elevation-glow",
  outline:
    "border border-white/15 bg-white/[0.03] text-white hover:border-brand/50 hover:bg-brand/10",
  ghost: "border border-transparent text-white/75 hover:bg-white/[0.06] hover:text-white",
  danger: "border border-brand/40 bg-brand/15 text-brand-soft hover:bg-brand/25",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-11 px-4 text-sm",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, icon, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      aria-label={(props as { "aria-label"?: string })["aria-label"]}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium tracking-tight transition-[transform,background-color,border-color,color] duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

export const fieldClass =
  "w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 transition focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60";

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, hint, error, children, className }: FieldProps) {
  return (
    <label htmlFor={htmlFor} className={cn("block space-y-1.5", className)}>
      <span className="text-xs font-medium text-white/70">{label}</span>
      {children}
      {hint && !error ? <span className="block text-[11px] text-white/45">{hint}</span> : null}
      {error ? <span className="block text-[11px] text-brand-soft">{error}</span> : null}
    </label>
  );
}

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn("kx-panel rounded-2xl p-5 shadow-elevation-panel", className)}>{children}</div>
  );
}

interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  accent?: boolean;
  icon?: ReactNode;
}

export function StatCard({ label, value, hint, accent, icon }: StatCardProps) {
  return (
    <div
      className={cn(
        "kx-panel relative overflow-hidden rounded-2xl p-4",
        accent && "border-brand/35",
      )}
    >
      {accent ? (
        <span className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-brand/25 blur-2xl" aria-hidden="true" />
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">
          {label}
        </span>
        {icon ? <span className="text-brand/80">{icon}</span> : null}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-white/45">{hint}</p> : null}
    </div>
  );
}

const badgeTones: Record<string, string> = {
  pending: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  reviewing: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  approved: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  rejected: "border-brand/40 bg-brand/10 text-brand-soft",
  active: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  suspended: "border-brand/40 bg-brand/10 text-brand-soft",
  admin: "border-brand/40 bg-brand/15 text-white",
  user: "border-white/15 bg-white/[0.05] text-white/75",
  neutral: "border-white/15 bg-white/[0.05] text-white/70",
};

export function Badge({ tone = "neutral", children }: { tone?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        badgeTones[tone] ?? badgeTones.neutral,
      )}
    >
      {children}
    </span>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-12 text-center">
      {icon ? <span className="text-brand/70">{icon}</span> : null}
      <p className="text-base font-semibold text-white">{title}</p>
      <p className="max-w-sm text-sm text-white/55">{description}</p>
      {action}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-brand", className)} aria-hidden="true" />;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{label}</p>
        {description ? <p className="mt-0.5 text-xs text-white/50">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition",
          checked ? "border-brand/60 bg-brand/80" : "border-white/15 bg-white/[0.06]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white transition-transform",
            checked ? "translate-x-[22px]" : "translate-x-0.5",
          )}
          style={{ height: 18, width: 18 }}
        />
      </button>
    </div>
  );
}
