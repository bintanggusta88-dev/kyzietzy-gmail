import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { Brand } from "@/components/generated/Brand";
import { Button, Card } from "@/components/generated/ui";
import { useAuth } from "@/components/generated/AuthProvider";

export default function AdminForbidden() {
  const { profile, session } = useAuth();

  return (
    <div className="kx-shell flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <PageMeta
        title="Akses Admin Terbatas, KYZIETZY GMAIL"
        description="Halaman ini hanya dapat diakses oleh akun dengan peran administrator."
        noindex
      />
      <div className="w-full max-w-md space-y-6">
        <Brand to={session ? "/dashboard" : "/"} />
        <Card className="space-y-4">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand/35 bg-brand/10 text-brand">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-white">Akses panel admin ditolak</h1>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              {session
                ? "Akun yang sedang masuk tidak memiliki peran administrator atau statusnya tidak aktif."
                : "Sesi admin tidak ditemukan. Silakan masuk dengan email yang memiliki hak operator."}
            </p>
            {profile?.email ? (
              <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/50">
                Akun: {profile.email}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {session ? (
              <Link to="/dashboard">
                <Button>Ke ruang kerja</Button>
              </Link>
            ) : (
              <Link to="/admin/login">
                <Button>Masuk admin</Button>
              </Link>
            )}
            <Link to="/login">
              <Button variant="outline">Masuk pengguna</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
