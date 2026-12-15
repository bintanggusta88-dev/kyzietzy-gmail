import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  Clock3,
  Eye,
  FileStack,
  Inbox,
  Megaphone,
  Plus,
  MailPlus,
  ShieldHalf,
  TrendingUp,
  Wallet,
  XCircle,
} from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
  StatCard,
} from "@/components/generated/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { listGeneratedAccounts, type GeneratedAccount } from "@/data/generated";
import {
  countDeposits,
  getDepositTrend,
  listDeposits,
  type DepositTrendPoint,
  type GmailDeposit,
} from "@/data/deposits";
import { listActivities, type ActivityLog } from "@/data/activities";
import { listAnnouncements, type Announcement } from "@/data/announcements";
import { getPlatformSettings, type PlatformSettings } from "@/data/balance";
import {
  ACTIVITY_TYPE_LABEL,
  ACTIVITY_TYPE_TONE,
  DEPOSIT_STATUS_LABEL,
  STATUS_TONE,
} from "@/lib/labels";
import { displayName, formatDate, formatDateTime, formatRupiah } from "@/lib/format";

interface Counts {
  total: number;
  pending: number;
  reviewing: number;
  approved: number;
  rejected: number;
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [deposits, setDeposits] = useState<GmailDeposit[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [trend, setTrend] = useState<DepositTrendPoint[]>([]);
  const [availableEmails, setAvailableEmails] = useState<GeneratedAccount[]>([]);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [
        depositCounts,
        depositPage,
        activityPage,
        announcementList,
        platformSettings,
        trendPoints,
        generatedList,
      ] = await Promise.all([
        countDeposits(profile.id),
        listDeposits({ userId: profile.id, limit: 5 }),
        listActivities({ userId: profile.id, limit: 5 }),
        listAnnouncements().catch(() => []),
        getPlatformSettings().catch(() => null),
        getDepositTrend(profile.id, 7).catch(() => []),
        listGeneratedAccounts({ status: "available" }).catch(() => []),
      ]);
      setCounts({
        total: depositCounts.total,
        pending: depositCounts.pending,
        reviewing: 0,
        approved: depositCounts.approved,
        rejected: depositCounts.rejected,
      });
      setDeposits(depositPage.items);
      setActivities(activityPage.items);
      setAnnouncements(announcementList);
      setSettings(platformSettings);
      setTrend(trendPoints);
      setAvailableEmails(generatedList);
    } catch {
      setCounts({ total: 0, pending: 0, reviewing: 0, approved: 0, rejected: 0 });
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const firstName = displayName(profile?.full_name, profile?.email).split(" ")[0];
  const latest = announcements[0] ?? null;
  const balance = profile?.balance ?? 0;
  const rate = settings?.rate_per_account ?? 5200;
  const minimum = settings?.min_withdrawal ?? 1200;
  const normalizedTrend = trend.map((point) => {
    const raw = point as DepositTrendPoint & { count?: number; fullLabel?: string };
    const count = Number(raw.count ?? raw.total ?? 0);
    return {
      date: raw.date,
      label: raw.label,
      fullLabel: raw.fullLabel ?? raw.label,
      count,
      approved: Number(raw.approved ?? 0),
    };
  });
  const trendMax = Math.max(...normalizedTrend.map((point) => point.count), 1);
  const weekTotal = normalizedTrend.reduce((sum, point) => sum + point.count, 0);
  const weekApproved = normalizedTrend.reduce((sum, point) => sum + point.approved, 0);
  return (
    <>
      <PageMeta
        title="Dashboard, KYZIETZY GMAIL"
        description="Ringkasan saldo, setoran akun Gmail, status peninjauan, pengumuman admin, dan aktivitas terbaru Anda."
      />

      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/40">
            Ruang kerja
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Halo, {firstName}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Resmi · Since 2026
            </span>
          </div>
          <p className="mt-1.5 text-sm text-white/50">
            {formatDate(new Date().toISOString())} · Ringkasan setoran dan saldo akun Anda.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/gmail">
            <Button icon={<Plus className="h-4 w-4" aria-hidden="true" />}>Setoran baru</Button>
          </Link>
          <Link to="/saldo">
            <Button variant="outline">Tarik saldo</Button>
          </Link>
        </div>
      </div>

      {profile?.role === "admin" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-brand/[0.07] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <ShieldHalf className="h-5 w-5 text-brand" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-white">Anda administrator</p>
              <p className="text-xs text-white/50">
                Setoran pengguna menunggu konfirmasi di panel admin.
              </p>
            </div>
          </div>
          <Link to="/admin/setoran">
            <Button size="sm" variant="outline">
              Buka panel admin
            </Button>
          </Link>
        </div>
      ) : null}

      {availableEmails.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.08] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <MailPlus className="h-5 w-5 text-emerald-300" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-white">
                {availableEmails.length} Generated email siap disetor
              </p>
              <p className="text-xs text-white/50">
                Diberikan admin untuk akun Anda. Setorkan sebelum dikirim ke pengguna lain.
              </p>
            </div>
          </div>
          <Link to="/gmail">
            <Button size="sm" variant="outline">
              Setorkan sekarang
            </Button>
          </Link>
        </div>
      ) : null}

      <section className="kx-panel relative mb-4 overflow-hidden rounded-2xl p-5 shadow-elevation-panel sm:p-6">
        <span
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-brand/35 bg-brand/10 text-brand">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/45">
                Saldo aktif
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {formatRupiah(balance)}
              </p>
              <p className="mt-1.5 text-xs text-white/45">
                {formatRupiah(rate)} per akun disetujui · minimal tarik {formatRupiah(minimum)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
              <p className="text-[11px] text-white/40">Menunggu</p>
              <p className="mt-0.5 text-lg font-semibold text-amber-300">
                {counts?.pending ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
              <p className="text-[11px] text-white/40">Disetujui</p>
              <p className="mt-0.5 text-lg font-semibold text-emerald-300">
                {counts?.approved ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
              <p className="text-[11px] text-white/40">Sedang dicek</p>
              <p className="mt-0.5 text-lg font-semibold text-sky-300">
                {counts?.reviewing ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
              <p className="text-[11px] text-white/40">Ditolak</p>
              <p className="mt-0.5 text-lg font-semibold text-brand-soft">
                {counts?.rejected ?? 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total setoran" value={counts?.total ?? 0} icon={<Inbox className="h-4 w-4" />} />
        <StatCard
          label="Menunggu"
          value={counts?.pending ?? 0}
          accent
          hint="Dalam antrean admin"
          icon={<Clock3 className="h-4 w-4" />}
        />
        <StatCard
          label="Sedang dicek"
          value={counts?.reviewing ?? 0}
          hint="Akun sedang diperiksa"
          icon={<Eye className="h-4 w-4" />}
        />
        <StatCard label="Disetujui" value={counts?.approved ?? 0} icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label="Ditolak" value={counts?.rejected ?? 0} icon={<XCircle className="h-4 w-4" />} />
      </div>

      <Card className="mt-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Pengumuman</h2>
        </div>
        {loading ? (
          <div className="flex h-24 items-center justify-center">
            <Spinner />
          </div>
        ) : latest ? (
          <div className="mt-3 space-y-2">
            {announcements.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAnnouncement(item)}
                aria-label={`Buka pengumuman ${item.title}`}
                className="w-full rounded-xl border border-white/8 bg-white/[0.02] p-3 text-left transition hover:border-brand/35"
              >
                <span className="flex items-center gap-2">
                  <BellRing className="h-3.5 w-3.5 shrink-0 text-brand/80" aria-hidden="true" />
                  <span className="truncate text-sm font-medium text-white">{item.title}</span>
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-white/50">
                  {item.body}
                </span>
                <span className="mt-1.5 block text-[11px] text-white/35">
                  {formatDateTime(item.created_at)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-white/40">
            Belum ada pengumuman yang diterbitkan.
          </p>
        )}
      </Card>
      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-white">Tren setoran 7 hari</h2>
              <p className="mt-0.5 text-[11px] text-white/40">
                Jumlah setoran per hari dari data akun Anda
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-white/40">Total pekan ini</p>
            <p className="text-sm font-semibold text-white">{weekTotal} setoran</p>
          </div>
        </div>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : normalizedTrend.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-xs text-white/40">
            Belum ada data tren untuk ditampilkan.
          </p>
        ) : (
          <>
            <div className="mt-5 flex h-44 items-end gap-2 sm:gap-3">
              {normalizedTrend.map((point) => (
                <div key={point.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] font-medium text-white/60">{point.count}</span>
                  <div className="flex h-28 w-full items-end justify-center rounded-lg bg-white/[0.04] px-1 pb-1">
                    <div
                      style={{
                        height: point.count === 0 ? "5%" : `${Math.max(12, Math.round((point.count / trendMax) * 100))}%`,
                      }}
                      title={`${point.fullLabel}: ${point.count} setoran`}
                      className="w-full rounded-md bg-gradient-to-t from-brand/35 to-brand transition-[height] duration-500"
                    />
                  </div>
                  <span className="truncate text-[10px] uppercase tracking-wide text-white/40">
                    {point.label}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-white/35">
              {weekTotal === 0
                ? "Belum ada setoran pada 7 hari terakhir. Kirim setoran pertama untuk mengisi grafik."
                : `${weekApproved} dari ${weekTotal} setoran disetujui pada 7 hari terakhir.`}
            </p>
          </>
        )}
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileStack className="h-4 w-4 text-brand" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">Setoran terbaru</h2>
            </div>
            <Link
              to="/gmail"
              className="inline-flex items-center gap-1 text-xs text-brand hover:text-brand-soft"
            >
              Kelola
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-3 flex-1">
            {loading ? (
              <div className="flex h-40 items-center justify-center">
                <Spinner />
              </div>
            ) : deposits.length === 0 ? (
              <EmptyState
                icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
                title="Belum ada setoran"
                description="Kirim setoran akun Gmail pertama Anda untuk mulai mengumpulkan saldo."
                action={
                  <Link to="/gmail">
                    <Button size="sm">Setoran baru</Button>
                  </Link>
                }
              />
            ) : (
              <>
                <div className="hidden overflow-hidden rounded-xl border border-white/8 md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                      <tr>
                        <th scope="col" className="px-3 py-2.5 font-medium">Akun</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">Tanggal</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                        <th scope="col" className="px-3 py-2.5 text-right font-medium">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {deposits.map((deposit) => (
                        <tr key={deposit.id} className="transition hover:bg-white/[0.04]">
                          <td className="px-3 py-2.5">
                            <p className="max-w-[190px] truncate font-medium text-white">
                              {deposit.account_email}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-white/35">
                              {deposit.account_name ?? "Tanpa nama tampilan"}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-white/45">
                            {formatDate(deposit.created_at)}
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge tone={STATUS_TONE[deposit.status]}>
                              {DEPOSIT_STATUS_LABEL[deposit.status]}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5 text-right text-xs">
                            {deposit.status === "approved" ? (
                              <span className="text-emerald-300">
                                +{formatRupiah(deposit.payout_amount)}
                              </span>
                            ) : (
                              <span className="text-white/30">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2 md:hidden">
                  {deposits.map((deposit) => (
                    <div
                      key={deposit.id}
                      className="rounded-xl border border-white/8 bg-white/[0.02] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-medium text-white">
                          {deposit.account_email}
                        </p>
                        <Badge tone={STATUS_TONE[deposit.status]}>
                          {DEPOSIT_STATUS_LABEL[deposit.status]}
                        </Badge>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-white/40">{formatDate(deposit.created_at)}</span>
                        <span className="text-white/60">
                          {deposit.status === "approved"
                            ? `+${formatRupiah(deposit.payout_amount)}`
                            : "Belum ada saldo"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-semibold text-white">Aksi cepat</h2>
            <div className="mt-3 space-y-2">
              <Link
                to="/gmail"
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-sm text-white/75 transition hover:border-brand/35 hover:text-white"
              >
                Catat setoran akun
                <ArrowUpRight className="h-4 w-4 text-brand" aria-hidden="true" />
              </Link>
              <Link
                to="/saldo"
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-sm text-white/75 transition hover:border-brand/35 hover:text-white"
              >
                Tarik saldo
                <ArrowUpRight className="h-4 w-4 text-brand" aria-hidden="true" />
              </Link>
              <Link
                to="/riwayat"
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-sm text-white/75 transition hover:border-brand/35 hover:text-white"
              >
                Lihat riwayat
                <ArrowUpRight className="h-4 w-4 text-brand" aria-hidden="true" />
              </Link>
              <Link
                to="/profil"
                className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-sm text-white/75 transition hover:border-brand/35 hover:text-white"
              >
                Lengkapi profil
                <ArrowUpRight className="h-4 w-4 text-brand" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Aktivitas terbaru</h2>
          <Link to="/riwayat" className="text-xs text-brand hover:text-brand-soft">
            Semua aktivitas
          </Link>
        </div>
        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Spinner />
          </div>
        ) : activities.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-xs text-white/40">
            Aktivitas akan tercatat otomatis setelah Anda membuat setoran atau memperbarui profil.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-white/6">
            {activities.map((activity) => (
              <li key={activity.id}>
                <Link
                  to={`/riwayat/${activity.id}`}
                  className="flex items-start gap-3 py-3 transition hover:bg-white/[0.03]"
                >
                  <span className="mt-0.5 rounded-lg border border-white/10 bg-white/[0.04] px-1.5 py-1 text-white/60">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-white">
                        {activity.title}
                      </span>
                      <Badge tone={ACTIVITY_TYPE_TONE[activity.type]}>
                        {ACTIVITY_TYPE_LABEL[activity.type]}
                      </Badge>
                    </span>
                    <span className="mt-1 block truncate text-xs text-white/45">
                      {activity.description ?? "Tanpa catatan tambahan"}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-[11px] text-white/35 sm:block">
                    {formatDateTime(activity.created_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={!!activeAnnouncement} onOpenChange={(open) => !open && setActiveAnnouncement(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{activeAnnouncement?.title}</DialogTitle>
            <DialogDescription className="text-white/50">
              {formatDateTime(activeAnnouncement?.created_at)}
            </DialogDescription>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/70">
            {activeAnnouncement?.body}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
