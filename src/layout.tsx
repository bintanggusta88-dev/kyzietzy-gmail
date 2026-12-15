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
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#ffffff",
          },
        }}
      />
    </AuthProvider>
  );
}
