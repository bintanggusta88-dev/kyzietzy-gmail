import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/components/generated/AuthProvider";
import { Button, Card, Spinner } from "@/components/generated/ui";
import { Brand } from "@/components/generated/Brand";

function BootScreen() {
  return (
    <div className="kx-shell flex min-h-[100dvh] items-center justify-center px-6">
      <div className="flex items-center gap-3 text-sm text-white/60">
        <Spinner />
        Memuat sesi…
      </div>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, profile, loading, error, refresh, signOut } = useAuth();
  const location = useLocation();

  if (loading) return <BootScreen />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (!profile) {
    return (
      <div className="kx-shell flex min-h-[100dvh] items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md space-y-4">
          <Brand to="/dashboard" />
          <div>
            <h2 className="text-lg font-semibold text-white">Profil belum siap</h2>
            <p className="mt-1 text-sm text-white/55">
              {error ?? "Kami tidak dapat memuat profil akun ini. Coba muat ulang sesi."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void refresh()}>Coba lagi</Button>
            <Button variant="outline" onClick={() => void signOut()}>
              Keluar
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, profile, loading, error, refresh } = useAuth();

  if (loading) return <BootScreen />;
  if (!session) return <Navigate to="/admin/login" replace />;

  if (!profile) {
    return (
      <div className="kx-shell flex min-h-[100dvh] items-center justify-center px-4">
        <Card className="w-full max-w-md space-y-4">
          <h2 className="text-lg font-semibold text-white">Profil admin belum siap</h2>
          <p className="text-sm text-white/55">{error ?? "Profil belum dapat dimuat."}</p>
          <div className="flex gap-2">
            <Button onClick={() => void refresh()}>Coba lagi</Button>
            <Link to="/dashboard">
              <Button variant="outline">Ke dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (profile.role !== "admin") return <Navigate to="/admin/forbidden" replace />;
  if (profile.account_status === "suspended") return <Navigate to="/admin/forbidden" replace />;

  return <>{children}</>;
}
