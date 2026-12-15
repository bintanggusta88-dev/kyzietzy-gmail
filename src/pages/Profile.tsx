import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Check,
  Copy,
  Gift,
  LogOut,
  Pencil,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import {
  Badge,
  Button,
  Card,
  Field,
  Spinner,
  StatCard,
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
import { updateMyProfile } from "@/data/profile";
import { countDeposits } from "@/data/deposits";
import { createActivity } from "@/data/activities";
import { supabase } from "@/lib/supabase";
import { DEFAULT_AVATAR } from "@/lib/media";
import { displayName, formatDate, formatRupiah } from "@/lib/format";

export default function Profile() {
  const navigate = useNavigate();
  const { profile, refresh, patchProfile, signOut } = useAuth();
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const [referralCode, setReferralCode] = useState("");
  const [referralCount, setReferralCount] = useState(0);
  const [referralClaimed, setReferralClaimed] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    setLoading(true);
    Promise.all([
      countDeposits(profile.id),
      supabase
        .from("profiles")
        .select("referral_code, referral_reward_claimed")
        .eq("id", profile.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("referred_by", profile.id),
    ])
      .then(([value, myRefRes, refCountRes]) => {
        if (!active) return;
        setCounts(value);
        const row = (myRefRes.data ?? {}) as {
          referral_code?: string | null;
          referral_reward_claimed?: boolean;
        };
        const fallbackCode = `KYZ${profile.id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
        setReferralCode(row.referral_code || fallbackCode);
        setReferralClaimed(Boolean(row.referral_reward_claimed));
        setReferralCount(refCountRes.count ?? 0);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile]);

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setAvatarUrl(profile?.avatar_url ?? "");
  }, [profile?.full_name, profile?.avatar_url]);

  const handleFileAvatar = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError("Ukuran foto maksimal 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    const name = fullName.trim();
    if (name.length < 2) {
      setError("Nama tampilan minimal 2 karakter.");
      return;
    }
    const cleanAvatar = avatarUrl.trim() || null;
    setSaving(true);
    setError(null);
    try {
      await updateMyProfile({ full_name: name, avatar_url: cleanAvatar });
      patchProfile({ full_name: name, avatar_url: cleanAvatar });
      setImgFailed(false);
      await createActivity({
        type: "profile_updated",
        title: "Profil diperbarui",
        description: `Nama tampilan diatur ke ${name}.`,
      }).catch(() => undefined);
      await refresh().catch(() => undefined);
      toast.success("Profil berhasil disimpan.");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally {
      setSaving(false);
    }
  };

  const copyReferral = async () => {
    if (!referralCode) return;
    const shareLink = `${window.location.origin}/registrasi?ref=${referralCode}`;
    try {
      await navigator.clipboard.writeText(
        `Daftar KYZIETZY GMAIL pakai kode referral saya: ${referralCode}\nLink: ${shareLink}`,
      );
      setCopiedRef(true);
      toast.success("Kode & link referral disalin!");
      setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      toast.info(`Kode referral Anda: ${referralCode}`);
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await signOut();
    navigate("/login", { replace: true });
  };

  if (!profile) {
    return (
      <div className="flex min-h-[50dvh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const name = displayName(profile.full_name, profile.email);
  const avatar = !imgFailed && profile.avatar_url ? profile.avatar_url : DEFAULT_AVATAR;
  const refProgress = Math.min(100, Math.round((referralCount / 25) * 100));
  return (
    <>
      <PageMeta
        title="Profil, KYZIETZY GMAIL"
        description="Kelola nama tampilan, foto profil, kode referral, ringkasan setoran, dan akses keluar akun."
      />

      <PageHeader
        title="Profil"
        description="Identitas akun, kode referral, dan ringkasan aktivitas setoran Anda."
        actions={
          <>
            <Link to="/pengaturan">
              <Button variant="ghost">Pengaturan</Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setOpen(true)}
              icon={<Pencil className="h-4 w-4" aria-hidden="true" />}
            >
              Ubah profil
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card className="flex flex-col items-center text-center">
          <div className="relative h-28 w-28 overflow-hidden rounded-2xl border border-white/12 bg-ink-800">
            <img
              src={avatar}
              alt={`Foto profil ${name}`}
              fetchPriority="high"
              loading="eager"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-white">{name}</h2>
          <p className="mt-0.5 break-all text-xs text-white/45">{profile?.email ?? "—"}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <Badge tone={profile?.role === "admin" ? "admin" : "user"}>
              {profile?.role === "admin" ? "Administrator" : "Pengguna"}
            </Badge>
            <Badge tone={profile?.account_status === "suspended" ? "suspended" : "active"}>
              {profile?.account_status === "suspended" ? "Ditangguhkan" : "Aktif"}
            </Badge>
          </div>
          <dl className="mt-5 w-full space-y-2 text-left text-xs">
            <div className="flex justify-between gap-2 border-t border-white/8 pt-2">
              <dt className="text-white/40">Bergabung</dt>
              <dd className="text-white/70">{formatDate(profile?.created_at)}</dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-white/8 pt-2">
              <dt className="text-white/40">Saldo</dt>
              <dd className="text-brand">{formatRupiah(profile?.balance ?? 0)}</dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-white/8 pt-2">
              <dt className="text-white/40">Metode masuk</dt>
              <dd className="text-white/70">Kode OTP email</dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Total setoran" value={loading ? "…" : counts.total} />
            <StatCard label="Menunggu" value={loading ? "…" : counts.pending} accent />
            <StatCard label="Disetujui" value={loading ? "…" : counts.approved} />
            <StatCard label="Ditolak" value={loading ? "…" : counts.rejected} />
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-brand" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">Kode Referral Saya</h2>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                Bonus Rp 35.000
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/60">
              Setiap referral dibiayai <span className="font-semibold text-white">Rp 35.000</span>{" "}
              dengan target <span className="font-semibold text-white">25 pengguna</span> yang
              mendaftar memakai kode referral Anda. Setelah 25 referral terkumpul, saldo Rp 35.000
              otomatis masuk ke <span className="font-semibold text-emerald-300">Saldo Aktif</span>.
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <div>
                <p className="text-[11px] text-white/45">Kode unik Anda</p>
                <p className="font-mono text-base font-bold tracking-wider text-white">
                  {referralCode || "MEMUAT..."}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void copyReferral()}
                icon={
                  copiedRef ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
              >
                {copiedRef ? "Tersalin" : "Salin kode & link"}
              </Button>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/60">Progres target referral</span>
                <span className="font-semibold text-white">
                  {referralCount} / 25 pengguna {referralClaimed ? "(Cair ke Saldo)" : ""}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-300"
                  style={{ width: `${refProgress}%` }}
                />
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">Keamanan akun</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              Akun ini tidak memakai kata sandi. Setiap masuk diverifikasi dengan kode sekali pakai
              yang dikirim ke email terdaftar, dan setiap pengguna hanya dapat membuka datanya
              sendiri.
            </p>
            <p className="mt-3 text-xs text-white/40">
              Email terverifikasi: {profile?.email ?? "—"}
            </p>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">Tentang KyzieTzy Gmail</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Resmi · Since 2026
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/60">
              Web ini resmi KyzieTzy Since 2026, ruang kerja setoran akun Gmail yang dikelola
              langsung oleh tim KyzieTzy untuk pengguna terdaftar.
            </p>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-white/50">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-4 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                Setiap setoran diperiksa admin dan keputusannya disertai catatan yang terlihat
                pengguna.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-4 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                Saldo bertambah otomatis setelah setoran disetujui, dengan tarif yang tampil di
                dashboard.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-4 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                Penarikan diproses ke DANA, GoPay, OVO, atau rekening bank sesuai data yang Anda
                kirim.
              </li>
            </ul>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href="https://t.me"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1e8cc2]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Group Telegram
              </a>
              <a
                href="https://t.me"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1e8cc2]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Channel Telegram
              </a>
            </div>
          </Card>

          <Card className="border-brand/25 bg-brand/[0.04]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Sesi akun</h2>
                <p className="mt-0.5 text-xs text-white/50">
          <Card className="border-brand/25 bg-brand/[0.04]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Sesi akun</h2>
                <p className="mt-0.5 text-xs text-white/50">
                  Keluar dari akun ini untuk beralih ke akun pengguna lain atau panel admin.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                loading={signingOut}
                onClick={() => void handleSignOut()}
                icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                className="w-full border-brand/40 text-brand-soft hover:bg-brand/15 hover:text-white sm:w-auto"
              >
                Keluar dari akun
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah profil</DialogTitle>
            <DialogDescription className="text-white/50">
              Ubah nama tampilan atau pilih foto profil dari galeri HP Anda.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Field label="Nama tampilan" htmlFor="profile-name">
              <input
                id="profile-name"
                type="text"
                aria-label="Nama tampilan"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className={fieldClass}
              />
            </Field>
            <Field label="Pilih foto dari galeri HP" htmlFor="profile-file">
              <input
                id="profile-file"
                type="file"
                accept="image/*"
                onChange={(event) => handleFileAvatar(event.target.files?.[0])}
                className="block w-full text-xs text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
            </Field>
            <Field
              label="Atau tautan foto profil"
              htmlFor="profile-avatar"
              hint="Opsional. Kosongkan untuk memakai gambar bawaan."
            >
              <input
                id="profile-avatar"
                type="text"
                aria-label="Tautan foto profil"
                value={avatarUrl}
                onChange={(event) => setAvatarUrl(event.target.value)}
                placeholder="https://…"
                className={fieldClass}
              />
            </Field>
            {error ? (
              <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
                {error}
              </p>
            ) : null}
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
