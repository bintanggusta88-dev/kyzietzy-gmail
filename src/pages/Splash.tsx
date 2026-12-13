import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";

const SPLASH_VIDEO =
  "https://website.xin";

const LOADING_MS = 20000;

export default function Splash() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      setProgress(Math.min(100, ((Date.now() - started) / LOADING_MS) * 100));
    }, 200);
    const unlock = setTimeout(() => setReady(true), 3000);
    return () => {
      clearInterval(timer);
      clearTimeout(unlock);
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      navigate(session ? "/dashboard" : "/login", { replace: true });
    }, LOADING_MS);
    return () => clearTimeout(timer);
  }, [loading, session, navigate]);

  return (
    <div className="kx-shell relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center">
      <PageMeta
        title="KYZIETZY GMAIL, Ruang kerja setoran akun Gmail"
        description="Catat setoran akun Gmail, pantau status peninjauan admin, dan telusuri riwayat aktivitas dalam satu ruang kerja privat."
      />

      <div className="relative flex w-full max-w-sm flex-col items-center">
        <div className="w-full max-w-[320px]">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-elevation-panel">
            <video
              src={SPLASH_VIDEO}
              aria-hidden="true"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Resmi · Since 2026
        </span>

        <h1 className="mt-4 text-balance text-xl font-semibold leading-snug tracking-tight text-white sm:text-2xl">
          Welcome To Gmail KyzieTzy
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/55">
          Menyiapkan ruang kerja setoran akun Gmail Anda. Mohon tunggu sebentar.
        </p>

        <div className="mt-6 w-full max-w-[260px]">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-200 ease-linear"
              style={{ width: `${progress}%` }}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-[11px] text-white/35">{Math.round(progress)}%</p>
        </div>

        {ready ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/login"
              className="rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white shadow-elevation-glow"
            >
              Masuk
            </Link>
            <Link
              to="/registrasi"
              className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white/75"
            >
              Buat akun
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
