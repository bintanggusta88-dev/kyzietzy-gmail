import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  ShieldHalf,
  UserRound,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/generated/AuthProvider";
import { Brand } from "@/components/generated/Brand";
import { Badge } from "@/components/generated/ui";
import { cn } from "@/lib/utils";
import { DEFAULT_AVATAR } from "@/lib/media";
import { displayName, initials } from "@/lib/format";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/gmail", label: "Gmail", icon: Inbox },
  { to: "/riwayat", label: "Riwayat", icon: History },
  { to: "/saldo", label: "Saldo", icon: Wallet },
  { to: "/profil", label: "Profil", icon: UserRound },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings },
];

function Avatar({ name, url }: { name: string | null; url: string | null }) {
  const [failed, setFailed] = useState(false);
  const src = url && !failed ? url : DEFAULT_AVATAR;
  return (
    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-ink-800">
      <span className="text-[11px] font-semibold text-white/70">{initials(name)}</span>
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </span>
  );
}

export function AppShell() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const name = displayName(profile?.full_name, profile?.email);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="kx-shell min-h-[100dvh]">
      <h1 className="sr-only">KYZIETZY GMAIL, ruang kerja setoran akun</h1>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/8 bg-ink-950 px-5 py-6 lg:flex">
        <Brand />
        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navigasi utama">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  isActive
                    ? "border border-brand/35 bg-brand/12 text-white shadow-elevation-glow"
                    : "border border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white",
                )
              }
            >
              <item.icon className="h-4.5 w-4.5" style={{ height: 18, width: 18 }} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
          {profile?.role === "admin" ? (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  "mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  isActive
                    ? "border border-brand/35 bg-brand/12 text-white"
                    : "border border-white/10 text-white/70 hover:border-brand/40 hover:text-white",
                )
              }
            >
              <ShieldHalf className="h-4.5 w-4.5" style={{ height: 18, width: 18 }} aria-hidden="true" />
              Panel Admin
            </NavLink>
          ) : null}
        </nav>

        <div className="mt-6 space-y-3 border-t border-white/8 pt-5">
          <div className="flex items-center gap-3">
            <Avatar name={profile?.full_name ?? null} url={profile?.avatar_url ?? null} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{name}</p>
              <div className="mt-1">
                <Badge tone={profile?.role === "admin" ? "admin" : "user"}>
                  {profile?.role === "admin" ? "Administrator" : "Pengguna"}
                </Badge>
              </div>
            </div>
          </div>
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

      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/8 bg-ink-950/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          {profile?.role === "admin" ? (
            <Link
              to="/admin/setoran"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 text-white/70"
              aria-label="Buka panel admin"
            >
              <ShieldHalf className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            to="/gmail"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-brand/40 bg-brand/15 text-brand"
            aria-label="Buat setoran baru"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/profil" aria-label="Buka profil">
            <Avatar name={profile?.full_name ?? null} url={profile?.avatar_url ?? null} />
          </Link>
        </div>
      </header>

      <div className="lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-10">
          <Outlet />
        </div>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/8 bg-ink-950 px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Navigasi bawah"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-between">
          {navItems.filter((item) => item.to !== "/pengaturan").map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2.5 text-[10px] font-medium transition",
                  isActive ? "text-brand" : "text-white/45",
                )
              }
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
