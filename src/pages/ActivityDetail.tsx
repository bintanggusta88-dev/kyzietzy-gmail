import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, CircleAlert, Inbox, UserRound } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import { getActivity, type ActivityLog } from "@/data/activities";
import { getDeposit, type GmailDeposit } from "@/data/deposits";
import { ACTIVITY_TYPE_LABEL, DEPOSIT_STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

export default function ActivityDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const [activity, setActivity] = useState<ActivityLog | null>(null);
  const [deposit, setDeposit] = useState<GmailDeposit | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    getActivity(id)
      .then(async (row) => {
        if (!active) return;
        setActivity(row);
        if (row?.entity_type === "deposit" && row.entity_id) {
          const related = await getDeposit(row.entity_id).catch(() => null);
          if (active) setDeposit(related);
        }
      })
      .catch(() => {
        if (active) setActivity(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <>
        <PageMeta
          title="Detail Aktivitas, KYZIETZY GMAIL"
          description="Rincian satu aktivitas setoran akun Gmail pada ruang kerja Anda."
        />
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      </>
    );
  }

  if (!activity) {
    return (
      <>
        <PageMeta
          title="Aktivitas Tidak Ditemukan, KYZIETZY GMAIL"
          description="Catatan aktivitas yang Anda buka tidak tersedia atau bukan milik akun Anda."
          noindex
        />
        <EmptyState
          icon={<CircleAlert className="h-6 w-6" aria-hidden="true" />}
          title="Aktivitas tidak ditemukan"
          description="Catatan ini tidak tersedia, sudah dihapus, atau bukan milik akun yang sedang masuk."
          action={
            <Link to="/riwayat">
              <Button size="sm">Kembali ke riwayat</Button>
            </Link>
          }
        />
      </>
    );
  }

  const isOwner = activity.user_id === profile?.id;
  const statusLabel = activity.status
    ? DEPOSIT_STATUS_LABEL[activity.status as keyof typeof DEPOSIT_STATUS_LABEL] ?? activity.status
    : ACTIVITY_TYPE_LABEL[activity.type];

  return (
    <>
      <PageMeta
        title={`${activity.title}, KYZIETZY GMAIL`}
        description={`Rincian aktivitas: ${activity.title}. ${activity.description ?? ""}`.trim()}
      />
      <PageHeader
        title="Detail aktivitas"
        description="Catatan lengkap satu kejadian beserta konteks setoran terkait."
        actions={
          <Link to="/riwayat">
            <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
              Kembali
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">
                {ACTIVITY_TYPE_LABEL[activity.type]}
              </p>
              <h2 className="mt-1.5 text-xl font-semibold text-white">{activity.title}</h2>
            </div>
            <Badge tone={activity.status ? (STATUS_TONE[activity.status as "pending"] ?? "neutral") : "neutral"}>
              {statusLabel}
            </Badge>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-white/65">
            {activity.description ?? "Tidak ada catatan tambahan pada aktivitas ini."}
          </p>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] text-white/40">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Waktu
              </dt>
              <dd className="mt-1 text-sm text-white/75">{formatDateTime(activity.created_at)}</dd>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] text-white/40">
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                Pelaku
              </dt>
              <dd className="mt-1 truncate text-sm text-white/75">
                {activity.actor_name ?? "Sistem"}
                {isOwner ? " (Anda)" : ""}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <h3 className="text-sm font-semibold text-white">Alur kejadian</h3>
            <ol className="mt-3 space-y-4 border-l border-white/10 pl-4">
              <li className="relative">
                <span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
                <p className="text-sm text-white/75">Aktivitas dicatat</p>
                <p className="mt-0.5 text-xs text-white/40">{formatDateTime(activity.created_at)}</p>
              </li>
              {activity.status ? (
                <li className="relative">
                  <span
                    className={
                      activity.status === "approved"
                        ? "absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-400"
                        : activity.status === "rejected"
                          ? "absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand"
                          : "absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-amber-400"
                    }
                    aria-hidden="true"
                  />
                  <p className="text-sm text-white/75">Status saat ini: {statusLabel}</p>
                  <p className="mt-0.5 text-xs text-white/40">
                    Diperbarui melalui peninjauan admin
                  </p>
                </li>
              ) : null}
            </ol>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-brand" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-white">Setoran terkait</h3>
            </div>
            {deposit ? (
              <div className="mt-3 space-y-2">
                <p className="break-all text-sm font-medium text-white">{deposit.account_email}</p>
                <p className="text-xs text-white/45">
                  {deposit.account_name ?? "Tanpa nama tampilan"}
                </p>
                <Badge tone={STATUS_TONE[deposit.status]}>
                  {DEPOSIT_STATUS_LABEL[deposit.status]}
                </Badge>
                <p className="text-xs text-white/45">
                  Dikirim {formatDateTime(deposit.created_at)}
                </p>
                {deposit.admin_note ? (
                  <p className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-xs text-white/55">
                    Catatan admin: {deposit.admin_note}
                  </p>
                ) : null}
                <Link to="/gmail" className="inline-block pt-1 text-xs text-brand hover:text-brand-soft">
                  Buka daftar setoran
                </Link>
              </div>
            ) : (
              <p className="mt-3 text-xs text-white/45">
                Tidak ada setoran terkait yang dapat ditampilkan untuk aktivitas ini.
              </p>
            )}
          </Card>
          <Card>
            <h3 className="text-sm font-semibold text-white">Butuh tindakan?</h3>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              Setoran yang masih menunggu dapat Anda ubah atau hapus sebelum admin meninjau.
            </p>
            <Link to="/gmail" className="mt-3 inline-block">
              <Button size="sm" variant="outline">Buat setoran baru</Button>
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}
