import { useCallback, useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Landmark, Save, X } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { PageHeader } from "@/components/generated/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Spinner,
  fieldClass,
} from "@/components/generated/ui";
import {
  getPlatformSettings,
  listWithdrawals,
  processWithdrawal,
  updatePlatformSettings,
  type Withdrawal,
  type WithdrawalStatus,
} from "@/data/balance";
import { listMembers, type MemberRow } from "@/data/profile";
import { createActivity } from "@/data/activities";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const statusLabel: Record<WithdrawalStatus, string> = {
  pending: "Menunggu",
  processing: "Diproses",
  paid: "Dibayar",
  rejected: "Ditolak",
};

const statusTone: Record<WithdrawalStatus, string> = {
  pending: "pending",
  processing: "pending",
  paid: "approved",
  rejected: "rejected",
};

const filters: { value: WithdrawalStatus | "all"; label: string }[] = [
  { value: "pending", label: "Menunggu" },
  { value: "paid", label: "Dibayar" },
  { value: "rejected", label: "Ditolak" },
  { value: "all", label: "Semua" },
];

export default function AdminWithdrawals() {
  const [status, setStatus] = useState<WithdrawalStatus | "all">("pending");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [items, setItems] = useState<Withdrawal[]>([]);
  const [total, setTotal] = useState(0);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [rate, setRate] = useState("5700");
  const [minimum, setMinimum] = useState("1200");
  const [savingSettings, setSavingSettings] = useState(false);
  const [target, setTarget] = useState<Withdrawal | null>(null);
  const [decision, setDecision] = useState<"paid" | "rejected">("paid");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pageData, memberList, settings] = await Promise.all([
        listWithdrawals({ status, limit: pageSize, offset: (page - 1) * pageSize }),
        listMembers(),
        getPlatformSettings(),
      ]);
      setItems(pageData.items);
      setTotal(pageData.total);
      setMembers(memberList);
      setRate(String(settings.rate_per_account));
      setMinimum(String(settings.min_withdrawal));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat penarikan");
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const ownerOf = (userId: string) => members.find((member) => member.id === userId);

  const saveSettings = async () => {
    const rateValue = Number(rate);
    const minValue = Number(minimum);
    if (!Number.isFinite(rateValue) || rateValue < 0) {
      toast.error("Tarif per akun tidak valid");
      return;
    }
    if (!Number.isFinite(minValue) || minValue < 0) {
      toast.error("Batas minimal tidak valid");
      return;
    }
    setSavingSettings(true);
    try {
      await updatePlatformSettings(rateValue, minValue);
      toast.success("Tarif dan batas minimal diperbarui");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan tarif");
    } finally {
      setSavingSettings(false);
    }
  };

  const openProcess = (item: Withdrawal) => {
    setTarget(item);
    setDecision("paid");
    setNote("");
    setError(null);
  };

  const submitProcess = async () => {
    if (!target) return;
    if (note.trim().length 
      <PageMeta
        title="Penarikan Saldo, Panel Admin KYZIETZY GMAIL"
        description="Proses permintaan penarikan saldo pengguna, atur tarif per akun dan batas minimal penarikan."
      />
      <PageHeader
        title="Penarikan saldo"
        description="Cairkan permintaan penarikan melalui transfer bank manual, lalu tandai dibayar atau tolak dengan catatan."
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Tarif per akun disetujui" htmlFor="rate-per-account" className="w-full sm:w-52">
            <input
              id="rate-per-account"
              type="number"
              min={0}
              value={rate}
              onChange={(event) => setRate(event.target.value)}
              aria-label="Tarif per akun disetujui"
              className={fieldClass}
            />
          </Field>
          <Field label="Minimal penarikan" htmlFor="min-withdrawal" className="w-full sm:w-52">
            <input
              id="min-withdrawal"
              type="number"
              min={0}
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
              aria-label="Minimal penarikan"
              className={fieldClass}
            />
          </Field>
          <Button
            onClick={() => void saveSettings()}
            loading={savingSettings}
            icon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            Simpan tarif
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-white/40">
          Tarif berlaku untuk setoran berikutnya yang disetujui. Saldo yang sudah masuk tidak
          berubah.
        </p>
      </Card>

      <Card className="mb-4">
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
      </Card>

      {loading ? (
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Landmark className="h-6 w-6" aria-hidden="true" />}
          title="Tidak ada penarikan pada filter ini"
          description="Permintaan penarikan pengguna akan muncul di sini setelah diajukan."
        />
      ) : (
        <>
          <div className="overflow-x-auto overflow-y-hidden rounded-2xl border border-white/8">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Pengguna</th>
                  <th scope="col" className="px-4 py-3 font-medium">Nominal</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Rekening</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {items.map((item) => {
                  const owner = ownerOf(item.user_id);
                  return (
                    <tr key={item.id} className="transition hover:bg-white/[0.04]">
                      <td className="px-4 py-3">
                        <p className="text-sm text-white">{owner?.full_name ?? "Pengguna"}</p>
                        <p className="mt-0.5 truncate text-xs text-white/40">
                          {owner?.email ?? "—"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-white/35 md:hidden">
                          {formatDateTime(item.created_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{formatRupiah(item.amount)}</p>
                        <p className="mt-0.5 text-[11px] text-white/35">
                          {formatDateTime(item.created_at)}
