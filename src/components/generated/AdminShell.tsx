import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Banknote, FileStack, LogOut, MailPlus } from "lucide-react";
import { useAuth } from "@/components/generated/AuthProvider";
import { Brand } from "@/components/generated/Brand";
import { cn } from "@/lib/utils";

const ADMIN_BG_VIDEO = "/loading.mp4";

const adminNav = [
  { to: "/admin/setoran", label: "Konfirmasi setoran", icon: FileStack },
  { to: "/admin/generate", label: "Generated Gmail", icon: MailPlus },
  { to: "/admin/penarikan", label: "Konfirmasi penarikan", icon: Banknote },
];

export function AdminShell() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-ink-950">
      <video
        src={ADMIN_BG_VIDEO}
        aria-hidden="true"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-55"
      />
      <div className="fixed inset-0 bg-ink-950/70" aria-hidden="true" />
      <div
        className="fixed inset-0 bg-gradient-to-b from-ink-950/60 via-ink-950/75 to-ink-950"
        aria-hidden="true"
      />
      <h1 className="sr-only">Ruang kerja admin KYZIETZY GMAIL</h1>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/10 bg-[#070708]/85 px-5 py-6 backdrop-blur-xl lg:flex">
        <Brand to="/admin/setoran" />
        <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.2em] text-brand/80">
          Ruang kerja admin
        </p>
        <nav className="mt-3 flex flex-1 flex-col gap-1" aria-label="Navigasi admin">
          {adminNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  isActive
                    ? "border border-brand/35 bg-brand/12 text-white"
                    : "border border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white",
                )
              }
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 pt-5">
          <p className="truncate px-1 text-xs text-white/45">
            {profile?.email ?? "Administrator"}
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-white/55 transition hover:bg-white/[0.05] hover:text-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070708]/80 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Brand to="/admin/setoran" compact subtitle="Admin" />
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1.5 text-[11px] text-white/70"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto overflow-y-hidden px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Navigasi admin seluler"
        >
          {adminNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs transition",
                  isActive ? "bg-brand/15 text-brand" : "text-white/55",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className="relative z-10 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 lg:px-8 lg:pt-10">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
