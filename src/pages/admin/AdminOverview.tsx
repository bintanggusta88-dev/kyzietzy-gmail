import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileStack,
  Megaphone,
  UsersRound,
  XCircle,
} from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import {
  Badge,
  Card,
  Spinner,
  StatCard,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import { countDeposits, listDeposits, type GmailDeposit } from "@/data/deposits";
import { listActivities, type ActivityLog } from "@/data/activities";
import { listMembers, type MemberRow } from "@/data/profile";
import { listAnnouncements, type Announcement } from "@/data/announcements";
import { ACTIVITY_TYPE_LABEL, DEPOSIT_STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

export default function AdminOverview() {
  const [counts, setCounts] = useState({ total: 0, pending: 0, reviewing: 0, approved: 0, rejected: 0 });
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [pending, setPending] = useState<GmailDeposit[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      countDeposits(),
      listMembers(),
      listActivities({ pageSize: 6 }),
      listDeposits({ status: "pending", limit: 4 }),
      listAnnouncements({ limit: 3 }),
    ])
      .then(([depositCounts, memberList, activityPage, pendingPage, announcementList]) => {
        if (!active) return;
        setCounts(depositCounts);
        setMembers(memberList);
        setActivities(activityPage.items);
        setPending(pendingPage.items);
        setAnnouncements(announcementList);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageMeta
        title="Ringkasan Admin, KYZIETZY GMAIL"
        description="Ringkasan antrean setoran, jumlah pengguna, aktivitas terbaru, dan pengumuman pada panel admin KYZIETZY GMAIL."
      />
      <PageHeader
        title="Ringkasan"
        description="Kondisi antrean setoran dan aktivitas terbaru seluruh pengguna."
        actions={
          <Link to="/admin/setoran" className="inline-flex items-center gap-1.5 rounded-xl border border-brand/40 bg-brand/15 px-3.5 py-2 text-sm text-white">
            Tinjau setoran
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total pengguna" value={loading ? "…" : members.length} icon={<UsersRound className="h-4 w-4" />} />
        <StatCard label="Setoran menunggu" value={loading ? "…" : counts.pending} accent icon={<Clock3 className="h-4 w-4" />} />
        <StatCard label="Setoran disetujui" value={loading ? "…" : counts.approved} icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard label="Setoran ditolak" value={loading ? "…" : counts.rejected} icon={<XCircle className="h-4 w-4" />} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileStack className="h-4 w-4 text-brand" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">Menunggu peninjauan</h2>
            </div>
            <span className="text-xs text-white/40">{counts.pending} antrean</span>
          </div>
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Spinner />
            </div>
          ) : pending.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-xs text-white/40">
              Tidak ada setoran yang menunggu. Antrean sudah bersih.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-white/6">
              {pending.map((deposit) => (
                <li key={deposit.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{deposit.account_email}</p>
                    <p className="text-[11px] text-white/40">
                      Dikirim {formatDateTime(deposit.created_at)}
                    </p>
                  </div>
                  <Link
                    to="/admin/setoran"
                    className="shrink-0 text-xs text-brand hover:text-brand-soft"
                  >
                    Tinjau
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Pengumuman terakhir</h2>
          </div>
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Spinner />
            </div>
          ) : announcements.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-white/40">
              Belum ada pengumuman.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {announcements.slice(0, 3).map((item) => (
                <li key={item.id} className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
                  <p className="truncate text-sm text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    {item.published ? "Terbit" : "Draf"}, {formatDateTime(item.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/admin/pengumuman"
            className="mt-3 inline-block text-xs text-brand hover:text-brand-soft"
          >
            Kelola pengumuman
          </Link>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Aktivitas terbaru semua pengguna</h2>
          <Link to="/admin/aktivitas" className="text-xs text-brand hover:text-brand-soft">
            Semua aktivitas
          </Link>
        </div>
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : activities.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-xs text-white/40">
            Belum ada aktivitas tercatat.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-white/6">
            {activities.map((activity) => (
              <li key={activity.id}>
                <Link
                  to={`/riwayat/${activity.id}`}
                  className="flex items-start justify-between gap-3 py-3 transition hover:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{activity.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-white/40">
                      {activity.actor_name ?? "Sistem"}, {activity.description ?? "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone="neutral">{ACTIVITY_TYPE_LABEL[activity.type]}</Badge>
                    <span className="hidden text-[11px] text-white/35 sm:block">
                      {formatDateTime(activity.created_at)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="mt-4 text-[11px] text-white/30">
        Status setoran terakhir: {counts.total} total, {counts.pending} menunggu ·{" "}
        {counts.approved} disetujui, {counts.rejected} ditolak.
      </p>
    </>
  );
}
