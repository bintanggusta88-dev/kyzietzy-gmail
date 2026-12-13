import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, ExternalLink, FileStack, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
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
  listDeposits,
  reviewDeposit,
  type DepositStatus,
  type GmailDeposit,
} from "@/data/deposits";
import { listMembers, type MemberRow } from "@/data/profile";
import { getPlatformSettings } from "@/data/balance";
import { createActivity } from "@/data/activities";
import { DEPOSIT_STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import { formatDateTime, formatRupiah } from "@/lib/format";

const filters: { value: DepositStatus | "all"; label: string }[] = [
  { value: "pending", label: "Menunggu" },
  { value: "reviewing", label: "Sedang dicek" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "all", label: "Semua" },
];

export default function AdminDeposits() {
  const [status, setStatus] = useState<DepositStatus | "all">("pending");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [items, setItems] = useState<GmailDeposit[]>([]);
  const [total, setTotal] = useState(0);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<GmailDeposit | null>(null);
  const [decision, setDecision] = useState<"reviewing" | "approved" | "rejected">("approved");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [rate, setRate] = useState(5700);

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
      const result = await listDeposits({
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
  }, [status, search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    listMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
    getPlatformSettings()
      .then((settings) => setRate(settings.rate_per_account))
      .catch(() => undefined);
  }, []);

  const ownerOf = (userId: string) => members.find((member) => member.id === userId);

  const openReview = (
    deposit: GmailDeposit,
    preset?: "reviewing" | "approved" | "rejected",
  ) => {
    setSelected(deposit);
    setDecision(
      preset ??
        (deposit.status === "approved"
          ? "approved"
          : deposit.status === "reviewing"
            ? "reviewing"
            : "rejected"),
    );
    setAdminNote(
      deposit.admin_note ??
        (preset === "reviewing" ? "Akun sedang kami cek, mohon tunggu hasilnya." : ""),
    );
    setFormError(null);
  };

  const submitReview = async () => {
    if (!selected) return;
    if (adminNote.trim().length 
      <PageMeta
        title="Tinjau Setoran, Panel Admin KYZIETZY GMAIL"
        description="Tinjau setoran akun Gmail, setujui atau tolak dengan catatan, dan pantau seluruh antrean setoran."
      />
      <PageHeader
        title="Konfirmasi setoran"
        description="Antrean akun Gmail yang dikirim pengguna. Tandai sedang dicek, lalu setujui atau tolak; setiap keputusan wajib disertai catatan yang langsung terlihat pengguna."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-white/50">
        <span>
          Tarif berlaku: <span className="font-semibold text-white">{formatRupiah(rate)}</span> per akun
          yang disetujui
        </span>
        <div className="flex items-center gap-3">
          <Link to="/admin/generate" className="font-medium text-brand hover:text-brand-soft">
            Kelola Generated Gmail
          </Link>
          <Link to="/admin/penarikan" className="font-medium text-white/55 hover:text-white">
            Ubah tarif
          </Link>
        </div>
      </div>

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
              placeholder="Cari email akun"
              aria-label="Cari setoran"
              className={`${fieldClass} pl-10`}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto overflow-y-hidden pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filters.map((filter) => (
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
          icon={<FileStack className="h-6 w-6" aria-hidden="true" />}
          title="Tidak ada setoran pada filter ini"
          description="Antrean untuk status yang dipilih sudah kosong atau belum ada pengajuan."
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {items.map((deposit) => (
              <div key={deposit.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium text-white">{deposit.account_email}</p>
                    <p className="mt-0.5 text-xs text-white/40">
                      {deposit.account_name ?? "Tanpa nama tampilan"}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[deposit.status]}>
                    {DEPOSIT_STATUS_LABEL[deposit.status]}
                  </Badge>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-white/35">
                  {formatDateTime(deposit.created_at)} · {ownerOf(deposit.user_id)?.email ?? "—"}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {deposit.status === "pending" || deposit.status === "reviewing" ? (
                    <>
                      <Button
                        size="sm"
                        icon={<Check className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => openReview(deposit, "approved")}
                      >
                        Setujui
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
