import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, History as HistoryIcon, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
  fieldClass,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import {
  listActivities,
  listActivitiesForExport,
  type ActivityLog,
  type ActivityType,
} from "@/data/activities";
import { ACTIVITY_TYPE_LABEL, DEPOSIT_STATUS_LABEL } from "@/lib/labels";
import { formatDateTime, toEndOfDay, toStartOfDay } from "@/lib/format";
import { downloadCsv, toCsv } from "@/lib/csv";

const typeOptions: (ActivityType | "all")[] = [
  "all",
  "deposit",
  "review",
  "account",
  "announcement",
  "security",
];

const statusOptions = ["all", "pending", "reviewing", "approved", "rejected"] as const;

const statusTone: Record<string, string> = {
  pending: "pending",
  reviewing: "reviewing",
  approved: "approved",
  rejected: "rejected",
};

function statusLabel(status: string | null): string {
  if (status === "pending") return "Menunggu";
  if (status === "reviewing") return "Sedang dicek";
  if (status === "approved") return "Disetujui";
  if (status === "rejected") return "Ditolak";
  return status ?? "";
}

export default function History() {
  const { profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const pageSize = profile?.rows_per_page ?? 10;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<ActivityType | "all">(
    (params.get("type") as ActivityType | null) ?? "all",
  );
  const [status, setStatus] = useState<string>(params.get("status") ?? "all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const result = await listActivities({
        userId: profile.id,
        type,
        status,
        search: search || undefined,
        from: from ? toStartOfDay(from) : undefined,
        to: to ? toEndOfDay(to) : undefined,
        page,
        pageSize,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat riwayat");
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [profile, type, status, search, from, to, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (type !== "all") next.set("type", type);
    if (status !== "all") next.set("status", status);
    setParams(next, { replace: true });
  }, [type, status, setParams]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = type !== "all" || status !== "all" || !!search || !!from || !!to;
  const rangeLabel = useMemo(() => {
    if (total === 0) return "0 aktivitas";
    return `${(page - 1) * pageSize + 1}–${Math.min(total, page * pageSize)} dari ${total} aktivitas`;
  }, [page, pageSize, total]);

  const reset = () => {
    setSearchInput("");
    setSearch("");
    setType("all");
    setStatus("all");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const exportCsv = async () => {
    if (!profile || exporting) return;
    setExporting(true);
    try {
      const rows = await listActivitiesForExport({
        userId: profile.id,
        type,
        status,
        search: search || undefined,
        from: from ? toStartOfDay(from) : undefined,
        to: to ? toEndOfDay(to) : undefined,
      });
      if (rows.length === 0) {
        toast.error("Tidak ada aktivitas yang cocok untuk diekspor");
        return;
      }
      const csv = toCsv(
        ["Waktu", "Jenis", "Judul", "Deskripsi", "Status", "Pelaku"],
        rows.map((activity) => [
          formatDateTime(activity.created_at),
          ACTIVITY_TYPE_LABEL[activity.type],
          activity.title,
          activity.description ?? "",
          activity.status ? statusLabel(activity.status) : ACTIVITY_TYPE_LABEL[activity.type],
          activity.actor_name ?? "Sistem",
        ]),
      );
      downloadCsv(`kyzietzy-riwayat-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      toast.success(`${rows.length} aktivitas diekspor ke CSV`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengekspor riwayat");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Riwayat Aktivitas, KYZIETZY GMAIL"
        description="Telusuri seluruh aktivitas setoran akun Gmail Anda dengan pencarian, filter status, jenis aktivitas, dan rentang tanggal."
      />
      <PageHeader
        title="Riwayat aktivitas"
        description="Setiap perubahan setoran, peninjauan admin, dan pembaruan akun tercatat di sini."
        actions={
          <Button
            variant="outline"
            onClick={() => void exportCsv()}
            loading={exporting}
            disabled={loading || total === 0}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
          >
            Ekspor CSV
          </Button>
        }
      />

      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari judul aktivitas"
              aria-label="Cari aktivitas"
              className={`${fieldClass} pl-10`}
            />
          </div>
          <div>
            <label htmlFor="filter-type" className="sr-only">
              Jenis aktivitas
            </label>
            <select
              id="filter-type"
              value={type}
              onChange={(event) => {
                setType(event.target.value as ActivityType | "all");
                setPage(1);
              }}
              className={fieldClass}
            >
              {typeOptions.map((option) => (
                <option key={option} value={option} className="bg-ink-900">
                  {option === "all" ? "Semua jenis" : ACTIVITY_TYPE_LABEL[option]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-status" className="sr-only">
              Status aktivitas
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            >
              {statusOptions.map((option) => (
                <option key={option} value={option} className="bg-ink-900">
                  {option === "all" ? "Semua status" : DEPOSIT_STATUS_LABEL[option]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-from" className="sr-only">
              Tanggal mulai
            </label>
            <input
              id="filter-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="filter-to" className="sr-only">
              Tanggal akhir
            </label>
            <input
              id="filter-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            />
          </div>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={reset} icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}>
              Reset filter
            </Button>
          ) : null}
        </div>
      </Card>
      {loading ? (
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="h-6 w-6" aria-hidden="true" />}
          title={hasFilters ? "Tidak ada hasil untuk filter ini" : "Belum ada aktivitas"}
          description={
            hasFilters
              ? "Coba longgarkan filter atau hapus kata kunci pencarian."
              : "Aktivitas akan tercatat otomatis saat Anda membuat setoran atau memperbarui profil."
          }
          action={
            hasFilters ? (
              <Button size="sm" variant="outline" onClick={reset}>
                Reset filter
              </Button>
            ) : (
              <Link to="/gmail">
                <Button size="sm">Buat setoran</Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-white/8 md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Waktu</th>
                  <th scope="col" className="px-4 py-3 font-medium">Aktivitas</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {items.map((activity) => (
                  <tr key={activity.id} className="transition hover:bg-white/[0.04]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-white/45">
                      {formatDateTime(activity.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/riwayat/${activity.id}`} className="group block">
                        <span className="block text-sm font-medium text-white group-hover:text-brand">
                          {activity.title}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block text-xs text-white/40">
                          {activity.description ?? "—"}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone[activity.status ?? ""] ?? "neutral"}>
                        {activity.status
                          ? statusLabel(activity.status)
                          : ACTIVITY_TYPE_LABEL[activity.type]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/riwayat/${activity.id}`}
                        className="text-xs text-white/55 transition hover:text-brand"
                      >
                        Buka
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((activity) => (
              <Link key={activity.id} to={`/riwayat/${activity.id}`} className="block">
                <Card className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 text-sm font-medium text-white">{activity.title}</p>
                    <Badge tone={statusTone[activity.status ?? ""] ?? "neutral"}>
                      {activity.status
                        ? statusLabel(activity.status)
                        : ACTIVITY_TYPE_LABEL[activity.type]}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-white/45">
                    {activity.description ?? "—"}
                  </p>
                  <p className="mt-2 text-[11px] text-white/35">
                    {formatDateTime(activity.created_at)}
                  </p>
                </Card>
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
            <p>{rangeLabel}</p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Sebelumnya
              </Button>
              <span className="text-white/55">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                icon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
              >
                Selanjutnya
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
