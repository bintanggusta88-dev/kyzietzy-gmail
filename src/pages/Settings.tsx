import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, MonitorSmartphone, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import {
  Button,
  Card,
  Toggle,
  fieldClass,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateMySettings } from "@/data/profile";
import { createActivity } from "@/data/activities";
import { supabase } from "@/lib/supabase";
import { formatDateTime } from "@/lib/format";

const pageSizeOptions =;

export default function Settings() {
  const { profile, refresh, patchProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [savingRows, setSavingRows] = useState(false);
  const [savingMotion, setSavingMotion] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [working, setWorking] = useState(false);

  const changeRows = async (value: number) => {
    setSavingRows(true);
    try {
      await updateMySettings({ rows_per_page: value });
      patchProfile({ rows_per_page: value });
      await refresh();
      toast.success(`Riwayat menampilkan ${value} baris per halaman`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan preferensi");
    } finally {
      setSavingRows(false);
    }
  };

  const changeMotion = async (next: boolean) => {
    setSavingMotion(true);
    try {
      await updateMySettings({ reduce_motion: next });
      patchProfile({ reduce_motion: next });
      document.documentElement.dataset.reduceMotion = next ? "true" : "false";
      toast.success(next ? "Efek animasi dikurangi" : "Efek animasi diaktifkan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan preferensi");
    } finally {
      setSavingMotion(false);
    }
  };

  const signOutAll = async () => {
    setWorking(true);
    try {
      await createActivity({
        type: "security",
        title: "Keluar dari semua perangkat",
        description: "Sesi di semua perangkat diakhiri oleh pengguna.",
      }).catch(() => undefined);
      await supabase.auth.signOut({ scope: "global" });
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengakhiri sesi");
    } finally {
      setWorking(false);
      setConfirmAll(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Pengaturan, KYZIETZY GMAIL"
        description="Atur tampilan riwayat, kurangi efek animasi, dan kelola sesi keamanan akun KYZIETZY GMAIL."
      />
      <PageHeader
        title="Pengaturan"
        description="Preferensi tampilan dan kendali sesi untuk akun Anda."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Tampilan</h2>
          </div>
          <div>
            <label htmlFor="rows-per-page" className="mb-1.5 block text-xs font-medium text-white/70">
              Baris per halaman pada daftar
            </label>
            <select
              id="rows-per-page"
              value={profile?.rows_per_page ?? 10}
              disabled={savingRows}
              onChange={(event) => void changeRows(Number(event.target.value))}
              className={fieldClass}
            >
              {pageSizeOptions.map((value) => (
                <option key={value} value={value} className="bg-ink-900">
                  {value} baris
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-white/40">
              Berlaku untuk daftar setoran Gmail dan riwayat aktivitas.
            </p>
          </div>
          <Toggle
            checked={Boolean(profile?.reduce_motion)}
            onChange={(next) => void changeMotion(next)}
            label="Kurangi efek animasi"
            description={
              savingMotion
                ? "Menyimpan preferensi…"
                : "Matikan transisi dan glow beranimasi pada perangkat yang lebih lambat."
            }
          />
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Keamanan</h2>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
            <p className="text-sm text-white/75">Kode OTP email</p>
            <p className="mt-1 text-xs leading-relaxed text-white/45">
              Tidak ada kata sandi tersimpan. Setiap masuk memerlukan kode sekali pakai dari email
              terdaftar.
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
            <p className="text-sm text-white/75">Masuk terakhir</p>
            <p className="mt-1 text-xs text-white/45">
              {formatDateTime(profile?.last_sign_in_at ?? null)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              icon={<MonitorSmartphone className="h-4 w-4" aria-hidden="true" />}
              onClick={() => setConfirmAll(true)}
            >
              Keluar dari semua perangkat
            </Button>
            <Button
              variant="ghost"
              icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
              onClick={async () => {
                await signOut();
                navigate("/login", { replace: true });
              }}
            >
              Keluar
            </Button>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-white">Informasi akun</h2>
        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          <div className="flex justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5">
            <dt className="text-white/40">Email</dt>
            <dd className="truncate text-white/70">{profile?.email ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5">
            <dt className="text-white/40">Peran</dt>
            <dd className="text-white/70">
              {profile?.role === "admin" ? "Administrator" : "Pengguna"}
            </dd>
          </div>
          <div className="flex justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5">
            <dt className="text-white/40">Status akun</dt>
            <dd className="text-white/70">
              {profile?.account_status === "suspended" ? "Ditangguhkan" : "Aktif"}
            </dd>
          </div>
          <div className="flex justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5">
            <dt className="text-white/40">Peninjauan setoran</dt>
            <dd className="text-white/70">Oleh administrator</dd>
          </div>
        </dl>
        <p className="mt-3 text-[11px] leading-relaxed text-white/35">
          Untuk menutup akun secara permanen, ajukan melalui administrator. Administrator dapat
          menangguhkan akun sehingga akses ruang kerja dihentikan.
        </p>
      </Card>

      <Dialog open={confirmAll} onOpenChange={setConfirmAll}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Keluar dari semua perangkat?</DialogTitle>
            <DialogDescription className="text-white/55">
              Seluruh sesi aktif akan diakhiri. Anda perlu meminta kode OTP baru untuk masuk kembali.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmAll(false)}>
              Batal
            </Button>
            <Button variant="danger" loading={working} onClick={() => void signOutAll()}>
              Akhiri semua sesi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
