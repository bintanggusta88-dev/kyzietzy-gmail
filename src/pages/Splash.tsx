import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";

const LOCAL_VIDEO = "/loading.mp4";
const FALLBACK_VIDEO =
  "https://website.xin";
const SPLASH_MUSIC = "/music.mp3";

const LOADING_MS = 20000;

export default function Splash() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [videoSrc, setVideoSrc] = useState(LOCAL_VIDEO);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / LOADING_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(timer);
        setDone(true);
      }
    }, 150);
    return () => {
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!done) return;
    navigate(session ? "/dashboard" : "/login", { replace: true });
  }, [done, session, navigate]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      void video.play().catch(() => undefined);
    }

    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.8;

    const startAudio = () => {
      audio.muted = false;
      void audio.play().catch(() => undefined);
    };

    startAudio();
    document.addEventListener("touchstart", startAudio, { passive: true });
    document.addEventListener("pointerdown", startAudio, { passive: true });

    return () => {
      document.removeEventListener("touchstart", startAudio);
      document.removeEventListener("pointerdown", startAudio);
    };
  }, []);

  return (
    <div className="kx-shell relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center">
      <PageMeta
        title="KYZIETZY GMAIL, Ruang kerja setoran akun Gmail"
        description="Catat setoran akun Gmail, pantau status peninjauan admin, dan telusuri riwayat aktivitas dalam satu ruang kerja privat."
      />

      <audio ref={audioRef} src={SPLASH_MUSIC} autoPlay loop preload="auto" />

      <div className="relative flex w-full max-w-sm flex-col items-center">
        <div className="w-full max-w-[320px]">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-elevation-panel">
            <video
              ref={videoRef}
              src={videoSrc}
              onError={() => {
                if (videoSrc !== FALLBACK_VIDEO) setVideoSrc(FALLBACK_VIDEO);
              }}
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
          Menyiapkan ruang kerja setoran akun Gmail Anda. Mohon tunggu hingga proses selesai.
        </p>

        <div className="mt-6 w-full max-w-[260px]">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-200 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-white/40">
            Memuat sistem… {Math.round(progress)}%
          </p>
        </div>
      </div>
    </div>
  );
}
