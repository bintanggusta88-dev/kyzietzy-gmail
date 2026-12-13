import { Link, useLocation } from "react-router-dom";
import { Brand } from "@/components/generated/Brand";
import { cn } from "@/lib/utils";

const publicPaths = new Set([
  "/",
  "/login",
  "/registrasi",
  "/pemulihan",
  "/admin/login",
  "/admin/forbidden",
]);

export function SiteFooter() {
  const { pathname } = useLocation();
  const isPublic = publicPaths.has(pathname);

  return (
    <footer
      className={cn(
        "border-t border-white/8 px-4 py-6 text-xs text-white/40",
        isPublic ? "lg:px-10" : "pb-24 lg:pl-72 lg:pr-10",
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Brand to={isPublic ? "/" : "/dashboard"} />
          <p>Ruang kerja setoran akun Gmail dengan data terpisah per pengguna.</p>
        </div>
        <nav aria-label="Tautan kaki" className="flex flex-wrap gap-x-4 gap-y-2">
          <Link to="/dashboard" className="transition hover:text-brand">
            Dashboard
          </Link>
          <Link to="/gmail" className="transition hover:text-brand">
            Setoran Gmail
          </Link>
          <Link to="/riwayat" className="transition hover:text-brand">
            Riwayat
          </Link>
          <Link to="/pengaturan" className="transition hover:text-brand">
            Pengaturan
          </Link>
        </nav>
      </div>
    </footer>
  );
}
