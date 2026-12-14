import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, History as HistoryIcon, Search } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
  fieldClass,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import { listActivities, type ActivityLog, type ActivityType } from "@/data/activities";
import { ACTIVITY_TYPE_LABEL } from "@/lib/labels";
import { formatDateTime, toEndOfDay, toStartOfDay } from "@/lib/format";

const typeOptions: (ActivityType | "all")[] = [
  "all",
  "deposit",
  "review",
  "account",
  "announcement",
  "security",
];

const statusTone: Record<string, string> = {
  pending: "pending",
  reviewing: "reviewing",
  approved: "approved",
  rejected: "rejected",
};

export default function AdminActivities() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<ActivityType | "all">("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [items, setItems] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, History as HistoryIcon, Search } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
  fieldClass,
} from "@/components/generated/ui";
import { PageHeader } from "@/components/generated/PageHeader";
import { listActivities, type ActivityLog, type ActivityType } from "@/data/activities";
import { ACTIVITY_TYPE_LABEL } from "@/lib/labels";
import { formatDateTime, toEndOfDay, toStartOfDay } from "@/lib/format";

const typeOptions: (ActivityType | "all")[] = [
  "all",
  "deposit",
  "review",
  "account",
  "announcement",
  "security",
];

const statusTone: Record<string, string> = {
  pending: "pending",
  reviewing: "reviewing",
  approved: "approved",
  rejected: "rejected",
};

export default function AdminActivities() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<ActivityType | "all">("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [items, setItems] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listActivities({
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
      toast.error(error instanceof Error ? error.message : "Gagal memuat aktivitas");
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [type, status, search, from, to, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <>
      <PageMeta
        title="Aktivitas Semua Pengguna, Panel Admin KYZIETZY GMAIL"
        description="Pantau seluruh aktivitas setoran, peninjauan, dan keamanan dari semua pengguna pada panel admin."
      />
      <PageHeader
        title="Aktivitas"
        description="Jejak audit seluruh pengguna, termasuk peninjauan yang Anda lakukan."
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
            <label htmlFor="admin-type" className="sr-only">
              Jenis aktivitas
            </label>
            <select
              id="admin-type"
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
            <label htmlFor="admin-status" className="sr-only">
              Status
            </label>
            <select
              id="admin-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            >
              <option value="all" className="bg-ink-900">Semua status</option>
              <option value="pending" className="bg-ink-900">Menunggu</option>
              <option value="reviewing" className="bg-ink-900">Sedang dicek</option>
              <option value="approved" className="bg-ink-900">Disetujui</option>
              <option value="rejected" className="bg-ink-900">Ditolak</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-from" className="sr-only">
              Dari tanggal
            </label>
            <input
              id="admin-from"
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="admin-to" className="sr-only">
              Sampai tanggal
            </label>
            <input
              id="admin-to"
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            />
          </div>
        </div>
      </Card>
      {loading ? (
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="h-6 w-6" aria-hidden="true" />}
          title="Tidak ada aktivitas yang cocok"
          description="Ubah filter jenis, status, atau rentang tanggal untuk melihat catatan lain."
        />
      ) : (
        <>
          <div className="overflow-x-auto overflow-y-hidden rounded-2xl border border-white/8">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                <tr>
                  <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Waktu</th>
                  <th scope="col" className="px-4 py-3 font-medium">Aktivitas</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Pelaku</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {items.map((activity) => (
                  <tr key={activity.id} className="transition hover:bg-white/[0.04]">
                    <td className="hidden whitespace-nowrap px-4 py-3 text-xs text-white/45 lg:table-cell">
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
                        <span className="mt-0.5 block text-[11px] text-white/35 lg:hidden">
                          {formatDateTime(activity.created_at)}
                        </span>
                      </Link>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-white/50 md:table-cell">
                      {activity.actor_name ?? "Sistem"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone[activity.status ?? ""] ?? "neutral"}>
                        {activity.status ?? ACTIVITY_TYPE_LABEL[activity.type]}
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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
            <p>{total} aktivitas</p>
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
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}￼EntertLoading(true);
    try {
      const result = await listActivities({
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
      toast.error(error instanceof Error ? error.message : "Gagal memuat aktivitas");
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [type, status, search, from, to, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <>
      <PageMeta
        title="Aktivitas Semua Pengguna, Panel Admin KYZIETZY GMAIL"
        description="Pantau seluruh aktivitas setoran, peninjauan, dan keamanan dari semua pengguna pada panel admin."
      />
      <PageHeader
        title="Aktivitas"
        description="Jejak audit seluruh pengguna, termasuk peninjauan yang Anda lakukan."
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
            <label htmlFor="admin-type" className="sr-only">
              Jenis aktivitas
            </label>
            <select
              id="admin-type"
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
            <label htmlFor="admin-status" className="sr-only">
              Status
            </label>
            <select
              id="admin-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            >
              <option value="all" className="bg-ink-900">Semua status</option>
              <option value="pending" className="bg-ink-900">Menunggu</option>
              <option value="reviewing" className="bg-ink-900">Sedang dicek</option>
              <option value="approved" className="bg-ink-900">Disetujui</option>
              <option value="rejected" className="bg-ink-900">Ditolak</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-from" className="sr-only">
              Dari tanggal
            </label>
            <input
              id="admin-from"
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className={fieldClass}
            />
          </div>
          <div>
