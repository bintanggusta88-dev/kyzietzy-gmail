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
    if (!(note.trim().length >= 4)) {
      setError("Tuliskan catatan minimal 4 karakter agar pengguna memahami statusnya.");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      await processWithdrawal(target.id, decision, note.trim());
      await createActivity({
        type: "security",
        title: decision === "paid" ? "Penarikan dibayar" : "Penarikan ditolak",
        description: `Penarikan ${formatRupiah(target.amount)}: ${note.trim()}`,
        status: decision === "paid" ? "approved" : "rejected",
        user_id: target.user_id,
        entity_type: "account",
        entity_id: target.id,
      });
      toast.success(decision === "paid" ? "Penarikan ditandai dibayar" : "Penarikan ditolak");
      setTarget(null);
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal memproses penarikan";
      setError(message);
      toast.error(message);
    } finally {
      setWorking(false);
    }
  };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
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
                        </p>
                      </td>
                      <td className="hidden px-4 py-3 text-xs text-white/50 md:table-cell">
                        {item.bank_name}
                        <span className="mt-0.5 block text-white/40">{item.account_number}</span>
                        <span className="mt-0.5 block text-white/40">a.n. {item.account_holder}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone[item.status]}>{statusLabel[item.status]}</Badge>
                        {item.admin_note ? (
                          <p className="mt-1 max-w-[180px] text-[11px] text-white/40">
                            {item.admin_note}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.status === "pending" || item.status === "processing" ? (
                          <Button size="sm" onClick={() => openProcess(item)}>
                            Proses
                          </Button>
                        ) : (
                          <span className="text-[11px] text-white/30">Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
            <p>{total} penarikan</p>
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

      <Dialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Proses penarikan</DialogTitle>
            <DialogDescription className="text-white/55">
              {target ? `${formatRupiah(target.amount)} ke ${target.bank_name} ${target.account_number} a.n. ${target.account_holder}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDecision("paid")}
                className={
                  decision === "paid"
                    ? "flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-3 py-2.5 text-sm text-emerald-300"
                    : "flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-white/55"
                }
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Sudah dibayar
              </button>
              <button
                type="button"
                onClick={() => setDecision("rejected")}
                className={
                  decision === "rejected"
                    ? "flex items-center justify-center gap-2 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2.5 text-sm text-brand-soft"
                    : "flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-white/55"
                }
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Tolak
              </button>
            </div>
            <Field
              label="Catatan"
              htmlFor="withdrawal-note"
              hint="Terlihat pengguna. Penolakan mengembalikan saldo otomatis."
            >
              <textarea
                id="withdrawal-note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={decision === "paid" ? "Contoh: transfer bank selesai." : "Contoh: nomor rekening tidak valid."}
                aria-label="Catatan pemrosesan penarikan"
                className={`${fieldClass} resize-none`}
              />
            </Field>
            {error ? (
              <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
                {error}
              </p>
            ) : null}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setTarget(null)}>
              Batal
            </Button>
            <Button loading={working} onClick={() => void submitProcess()}>
              Simpan keputusan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
