import { Suspense, useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { RouteScrollManager } from "./components/common/RouteScrollManager";
import { AuthProvider } from "./components/generated/AuthProvider";
import { Spinner } from "./components/generated/ui";

export function Layout() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.75;

    const startAudio = () => {
      audio.muted = false;
      void audio.play().catch(() => undefined);
    };

    startAudio();
    document.addEventListener("touchstart", startAudio, { passive: true });
    document.addEventListener("pointerdown", startAudio, { passive: true });
    document.addEventListener("keydown", startAudio, { passive: true });

    return () => {
      document.removeEventListener("touchstart", startAudio);
      document.removeEventListener("pointerdown", startAudio);
      document.removeEventListener("keydown", startAudio);
    };
  }, []);

  return (
    <AuthProvider>
      <audio ref={audioRef} src="/music.mp3" autoPlay loop preload="auto" />

      <div className="kx-lightning-bg" aria-hidden="true">
        <div className="kx-lightning-flash" />
        <svg className="kx-lightning-bolt kx-bolt-1" viewBox="0 0 120 320" fill="none">
          <path
            d="M72 0 L42 115 L78 115 L28 240 L64 240 L18 320"
            stroke="#ff1e1e"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <svg className="kx-lightning-bolt kx-bolt-2" viewBox="0 0 120 320" fill="none">
          <path
            d="M45 0 L82 105 L48 105 L96 225 L56 225 L102 320"
            stroke="#ff2a2a"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <RouteScrollManager />
      <Suspense
        fallback={
          <div className="kx-shell flex min-h-[100dvh] items-center justify-center">
            <Spinner />
          </div>
        }
      >
        <Outlet />
      </Suspense>
      <Toaster
        theme="dark"
        position="top-center"
        richColors
        closeButton
        toastOptions={{
          style: {
            background: "#111114",
            border: "1px solid rgba(255,30,30,0.45)",
            color: "#ffffff",
          },
        }}
      />
    </AuthProvider>
  );
}
