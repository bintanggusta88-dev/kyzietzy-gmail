import { useEffect, useState } from "react";
import { Bell, Eye, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import {
  Badge,
  Button,
  Card,
  Field,
  Toggle,
  fieldClass,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import {
  getUserSettings,
  updateUserSettings,
  type UserSettings,
} from "@/data/profile";
import { createActivity } from "@/data/activities";
import { applyMotionPreference } from "@/lib/motion";
import { formatDateTime } from "@/lib/format";

const pageSizeOptions = Array.of(10, 20, 50);

export default function Settings() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    getUserSettings(profile.id)
      .then((row) => {
        if (!active || !row) return;
        setSettings(row);
        setNotifyEmail(row.notify_email);
        setRowsPerPage(row.rows_per_page);
        setReduceMotion(row.reduce_motion);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const updated = await updateUserSettings(profile.id, {
        notify_email: notifyEmail,
        rows_per_page: rowsPerPage,
        reduce_motion: reduceMotion,
      });
      setSettings(updated);
      applyMotionPreference(reduceMotion);
      await createActivity({
        type: "account",
        title: "Pengaturan diperbarui",
        description: `Notifikasi email ${notifyEmail ? "aktif" : "nonaktif"}, ${rowsPerPage} baris per halaman.`,
        user_id: profile.id,
        entity_type: "account",
        entity_id: profile.id,
      });
      toast.success("Pengaturan tersimpan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Pengaturan, KYZIETZY GMAIL"
        description="Atur notifikasi email, kepadatan tabel, pengurangan animasi, dan pantau status keamanan akun Anda."
      />
      <PageHeader
        title="Pengaturan"
        description="Preferensi ruang kerja dan status keamanan akun Anda."
      />
      <div className="space-y-4">
        <Card>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Notifikasi</h2>
          </div>
          <div className="mt-4">
            <Toggle
              id="notify-email"
              checked={notifyEmail}
              onChange={setNotifyEmail}
              label="Notifikasi email untuk hasil tinjauan"
              description="Kirim pemberitahuan ke email terdaftar ketika status setoran diperbarui oleh admin."
            />
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Tampilan & aksesibilitas</h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Jumlah baris default per halaman" htmlFor="rows-per-page">
              <select
                id="rows-per-page"
                value={rowsPerPage}
                onChange={(event) => setRowsPerPage(Number(event.target.value))}
                className={fieldClass}
              >
                {pageSizeOptions.map((option) => (
                  <option key={option} value={option} className="bg-ink-900">
                    {option} baris
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex items-center">
              <Toggle
                id="reduce-motion"
                checked={reduceMotion}
                onChange={(checked) => {
                  setReduceMotion(checked);
                  applyMotionPreference(checked);
                }}
                label="Kurangi animasi"
                description="Matikan transisi dan gerakan latar untuk kenyamanan baca."
              />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Keamanan & status akun</h2>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Metode masuk</dt>
              <dd className="mt-1 text-sm text-white">Kode OTP email</dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Status akun</dt>
              <dd className="mt-1">
                <Badge tone={settings?.account_status === "suspended" ? "suspended" : "active"}>
                  {settings?.account_status === "suspended" ? "Ditangguhkan" : "Aktif"}
                </Badge>
              </dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">Login terakhir</dt>
              <dd className="mt-1 text-xs text-white/60">
                {formatDateTime(settings?.last_sign_in_at)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-white/35">
            <Eye className="h-3.5 w-3.5 text-brand/70" aria-hidden="true" />
            Peran akun dikelola oleh administrator sistem dan tidak dapat diubah mandiri.
          </p>
        </Card>

        <div className="flex justify-end">
          <Button loading={saving} onClick={() => void handleSave()}>
            Simpan pengaturan
          </Button>
        </div>
      </div>
    </>
  );
}
