import { useEffect, useState } from "react";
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
  const { profile, refresh } = useAuth();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [deposits, setDeposits] = useState<GmailDeposit[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [trend, setTrend] = useState<DepositTrendPoint[]>([]);
  const [availableEmails, setAvailableEmails] = useState<GeneratedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    setLoading(true);
    Promise.all([
      countDeposits(profile.id),
      listDeposits({ userId: profile.id, limit: 5 }),
      listActivities({ userId: profile.id, pageSize: 5 }),
      listAnnouncements({ publishedOnly: true, limit: 3 }),
      getPlatformSettings(),
      getDepositTrend(profile.id),
      listGeneratedAccounts({ userId: profile.id, status: "available" }),
    ])
      .then(([depositCounts, depositPage, activityPage, announcementList, platformSettings, trendPoints, generatedList]) => {
        if (!active) return;
        setCounts(depositCounts);
        setDeposits(depositPage.items);
        setActivities(activityPage.items);
        setAnnouncements(announcementList);
        setSettings(platformSettings);
        setTrend(trendPoints);
        setAvailableEmails(generatedList);
      })
      .catch(() => {
        if (!active) return;
        setCounts({ total: 0, pending: 0, reviewing: 0, approved: 0, rejected: 0 });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const firstName = displayName(profile?.full_name, profile?.email).split(" ")[0];
  const latest = announcements[0] ?? null;
  const balance = profile?.balance ?? 0;
  const rate = settings?.rate_per_account ?? 5700;
  const minimum = settings?.min_withdrawal ?? 1200;
  const trendMax = Math.max(...trend.map((point) => point.count), 1);
  const weekTotal = trend.reduce((sum, point) => sum + point.count, 0);
  const weekApproved = trend.reduce((sum, point) => sum + point.approved, 0);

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
