import { Suspense, useEffect, useMemo, useRef } from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { RouteScrollManager } from "./components/common/RouteScrollManager";
import { AuthProvider } from "./components/generated/AuthProvider";
import { Spinner } from "./components/generated/ui";

export function Layout() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const snowflakes = useMemo(
    () =>
      Array.from({ length: 18 }, (_, index) => ({
        id: index,
        left: `${(index * 5.6) % 100}%`,
        size: 3 + (index % 3),
        duration: 9 + (index % 5) * 1.8,
        delay: -(index * 0.8),
        opacity: 0.35 + (index % 4) * 0.12,
      })),
    [],
  );

  useEffect(() => {
    const audio = audioRef.current;
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      void video.play().catch(() => undefined);
    }
    if (!audio) return;
    audio.volume = 0.75;

    const startMedia = () => {
      if (video && video.paused) {
        video.muted = true;
        void video.play().catch(() => undefined);
      }
      audio.muted = false;
      void audio.play().catch(() => undefined);
    };

    startMedia();
    document.addEventListener("touchstart", startMedia, { passive: true });
    document.addEventListener("pointerdown", startMedia, { passive: true });
    document.addEventListener("keydown", startMedia, { passive: true });

    return () => {
      document.removeEventListener("touchstart", startMedia);
      document.removeEventListener("pointerdown", startMedia);
      document.removeEventListener("keydown", startMedia);
    };
  }, []);

  return (
    <AuthProvider>
      <audio ref={audioRef} src="/music.mp3" autoPlay loop preload="auto" />

      <div className="kx-video-bg" aria-hidden="true">
        <video
          ref={videoRef}
          src="/bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="kx-video-media"
        />
        <div className="kx-video-overlay" />
      </div>

      <div className="kx-snow-bg" aria-hidden="true">
        {snowflakes.map((flake) => (
          <span
            key={flake.id}
            className="kx-snowflake"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
            }}
          />
        ))}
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
            border: "1px solid rgba(255,255,255,0.16)",
            color: "#ffffff",
          },
        }}
      />
    </AuthProvider>
  );
}
