import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Inbox, Plus, Search } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createDeposit,
  listDeposits,
  type DepositStatus,
  type GmailDeposit,
} from "@/data/deposits";
import { listGeneratedAccounts, type GeneratedAccount } from "@/data/generated";
import { createActivity } from "@/data/activities";
import { DEPOSIT_STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";

const statusFilters: { value: DepositStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "pending", label: "Menunggu" },
  { value: "reviewing", label: "Sedang dicek" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
];

export default function Gmail() {
  const { profile } = useAuth();
  const pageSize = profile?.rows_per_page ?? 10;

  const [status, setStatus] = useState<DepositStatus | "all">("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<GmailDeposit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generated, setGenerated] = useState<GeneratedAccount[]>([]);
  const [generatedLoading, setGeneratedLoading] = useState(true);
  const [selected, setSelected] = useState<GeneratedAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadDeposits = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const result = await listDeposits({
        userId: profile.id,
        status,
        search: search || undefined,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat setoran");
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [profile, status, search, page, pageSize]);

  const loadGenerated = useCallback(async () => {
    if (!profile) return;
    setGeneratedLoading(true);
    try {
      const list = await listGeneratedAccounts({ userId: profile.id, status: "available" });
      setGenerated(list);
    } catch {
      setGenerated([]);
    } finally {
      setGeneratedLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadDeposits();
  }, [loadDeposits]);

  useEffect(() => {
    void loadGenerated();
  }, [loadGenerated]);

  const submit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await createDeposit({
        account_email: selected.email,
        generated_account_id: selected.id,
      });
      await createActivity({
        type: "deposit",
        title: "Setoran dikirim",
        description: `Setoran akun ${selected.email} dikirim dan menunggu peninjauan admin.`,
        status: "pending",
        entity_type: "deposit",
      });
      toast.success("Setoran dikirim untuk ditinjau");
      setSelected(null);
      setPage(1);
      await Promise.all([loadDeposits(), loadGenerated()]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengirim setoran");
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const rangeLabel = useMemo(() => {
    if (total === 0) return "0 setoran";
    const start = (page - 1) * pageSize + 1;
    const end = Math.min(total, page * pageSize);
    return `${start}–${end} dari ${total} setoran`;
  }, [page, pageSize, total]);

  return (
    <>
      <PageMeta
        title="Setoran Gmail, KYZIETZY GMAIL"
        description="Setorkan alamat Gmail yang diberikan admin, pantau status peninjauan, dan lihat catatan admin pada setiap setoran."
      />
      <PageHeader
        title="Setoran Gmail"
        description="Pilih salah satu Generated email dari admin, lalu kirim untuk ditinjau. Data yang sudah dikirim tidak dapat diubah."
      />

      {profile?.role === "admin" ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/30 bg-brand/[0.08] px-3.5 py-2.5">
          <p className="text-xs text-white/70">
            Halaman ini menampilkan setoran milik Anda sendiri. Untuk menyetujui setoran
            pengguna, gunakan panel admin.
          </p>
          <Link to="/admin/setoran" className="text-xs font-medium text-brand hover:text-brand-soft">
            Buka panel admin
          </Link>
        </div>
      ) : null}

      <Card className="mb-4">
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Generated email</h2>
        </div>
        <p className="mt-1 text-xs text-white/45">
          Alamat ini ditentukan admin untuk akun Anda. Setiap email hanya bisa disetor satu kali.
        </p>

        {generatedLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Spinner />
          </div>
        ) : generated.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-white/40">
            Belum ada Generated email baru untuk akun Anda.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {generated.map((account) => (
              <div
                key={account.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{account.email}</p>
                  <p className="mt-0.5 text-[11px] text-white/35">Belum disetor</p>
                </div>
                <Button size="sm" onClick={() => setSelected(account)}>
                  Setorkan
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari alamat email akun"
              aria-label="Cari setoran"
              className={`${fieldClass} pl-10`}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto overflow-y-hidden pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {statusFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  setStatus(filter.value);
                  setPage(1);
                }}
                className={
                  status === filter.value
                    ? "shrink-0 whitespace-nowrap rounded-xl border border-brand/40 bg-brand/15 px-3 py-2 text-xs font-medium text-white"
                    : "shrink-0 whitespace-nowrap rounded-xl border border-white/10 px-3 py-2 text-xs text-white/55 transition hover:border-white/20 hover:text-white"
                }
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title={search || status !== "all" ? "Tidak ada setoran yang cocok" : "Belum ada setoran"}
          description={
            search || status !== "all"
              ? "Ubah kata kunci atau filter status untuk menemukan setoran lain."
              : "Setorkan salah satu Generated email dari admin untuk mulai."
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-white/8 md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Akun Gmail</th>
                  <th scope="col" className="px-4 py-3 font-medium">Dikirim</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Catatan admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {items.map((deposit) => (
