import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Banknote, Landmark, ShieldCheck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import { PageHeader } from "@/components/generated/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Spinner,
  StatCard,
  fieldClass,
} from "@/components/generated/ui";
import {
  getPlatformSettings,
  listMyWithdrawals,
  requestWithdrawal,
  type PlatformSettings,
  type Withdrawal,
  type WithdrawalStatus,
} from "@/data/balance";
import { createActivity } from "@/data/activities";
import { formatDateTime, formatRupiah } from "@/lib/format";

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

interface FormState {
  amount: string;
  method: string;
  bank: string;
  account_number: string;
  account_holder: string;
}

const withdrawMethods = ["DANA", "GoPay", "OVO", "Bank"];

const bankOptions = ["BRI", "BNI", "Mandiri", "BCA", "BSI", "CIMB Niaga", "Permata", "BTN", "Danamon"];

const emptyForm: FormState = {
  amount: "",
  method: "DANA",
  bank: "BRI",
  account_number: "",
  account_holder: "",
};

export default function Saldo() {
  const { profile, refresh } = useAuth();
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const balance = profile?.balance ?? 0;
  const minimum = settings?.min_withdrawal ?? 1200;
  const rate = settings?.rate_per_account ?? 5700;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [platformSettings, rows] = await Promise.all([
        getPlatformSettings(),
        listMyWithdrawals(),
      ]);
      setSettings(platformSettings);
      setWithdrawals(rows);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat saldo");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    const amount = Number(form.amount.replace(/[^\d]/g, ""));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Masukkan nominal penarikan yang valid.");
      return;
    }
    if (amount < minimum) {
      setError(`Nominal minimal penarikan ${formatRupiah(minimum)}.`);
      return;
    }
    if (amount > balance) {
      setError("Nominal melebihi saldo tersedia.");
      return;
    }
    if (form.method === "Bank" && form.bank.trim().length < 2) {
      setError("Pilih bank tujuan penarikan.");
      return;
    }
    if (form.account_number.trim().length < 5) {
      setError("Lengkapi nomor rekening atau nomor tujuan dengan benar.");
      return;
    }
    if (form.account_holder.trim().length < 2) {
      setError("Masukkan nama pemilik rekening atau akun.");
      return;
    }
    const destination =
      form.method === "Bank" ? `Bank ${form.bank.trim()}` : form.method;
    setSubmitting(true);
    setError(null);
    try {
      await requestWithdrawal({
        amount,
        bank_name: destination,
        account_number: form.account_number.trim(),
        account_holder: form.account_holder.trim(),
      });
      await createActivity({
        type: "security",
        title: "Penarikan saldo diajukan",
        description: `Pengajuan penarikan ${formatRupiah(amount)} ke ${destination} a.n. ${form.account_holder.trim()}.`,
        status: "pending",
      });
      toast.success("Pengajuan penarikan dikirim");
      setForm(emptyForm);
      setFormOpen(false);
      await Promise.all([load(), refresh()]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mengajukan penarikan";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Saldo dan Penarikan, KYZIETZY GMAIL"
        description="Lihat saldo hasil setoran akun Gmail yang disetujui dan ajukan penarikan ke rekening bank Anda."
      />
      <PageHeader
        title="Saldo dan penarikan"
        description="Saldo bertambah otomatis saat setoran akun disetujui. Pencairan diproses admin melalui transfer bank."
        actions={
          <Button
            onClick={() => setFormOpen(true)}
            disabled={balance < minimum}
            icon={<Banknote className="h-4 w-4" aria-hidden="true" />}
          >
            Tarik saldo
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="relative overflow-hidden">
          <span className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-brand/20 blur-3xl" aria-hidden="true" />
          <div className="flex items-center gap-2 text-white/60">
            <Wallet className="h-4 w-4 text-brand" aria-hidden="true" />
            <span className="text-xs font-medium">Saldo aktif</span>
          </div>
          <p className="mt-3 text-4xl font-semibold tracking-tight text-white">
            {formatRupiah(balance)}
          </p>
          <p className="mt-2 text-xs text-white/45">
            Tarif {formatRupiah(rate)} per akun yang disetujui. Minimal penarikan{" "}
            {formatRupiah(minimum)}.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/gmail">
              <Button size="sm" variant="outline">Tambah setoran</Button>
            </Link>
            <Link to="/riwayat">
              <Button size="sm" variant="ghost">
                Riwayat
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Tarif per akun" value={formatRupiah(rate)} />
          <StatCard label="Minimal tarik" value={formatRupiah(minimum)} />
          <StatCard
            label="Total penarikan"
            value={withdrawals.length}
            hint="Semua pengajuan"
          />
          <StatCard
            label="Dibayar"
            value={withdrawals.filter((item) => item.status === "paid").length}
            accent
          />
        </div>
      </div>

      {formOpen ? (
        <Card className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Ajukan penarikan</h2>
              <p className="mt-0.5 text-xs text-white/45">
                Saldo dipotong saat pengajuan dibuat, lalu dicairkan admin ke rekening Anda.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
              Tutup
            </Button>
          </div>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <Field
              label="Nominal penarikan"
              htmlFor="withdraw-amount"
              hint={`Saldo tersedia ${formatRupiah(balance)}`}
            >
              <input
                id="withdraw-amount"
                type="number"
                min={minimum}
                max={balance}
                inputMode="numeric"
                value={form.amount}
                onChange={(event) => setForm({ ...form, amount: event.target.value })}
                placeholder={String(minimum)}
                aria-label="Nominal penarikan"
                className={fieldClass}
              />
            </Field>
            <Field label="Metode penarikan" htmlFor="withdraw-method">
              <select
                id="withdraw-method"
                value={form.method}
                onChange={(event) => setForm({ ...form, method: event.target.value })}
                aria-label="Metode penarikan"
                className={fieldClass}
              >
                {withdrawMethods.map((method) => (
                  <option key={method} value={method} className="bg-ink-900">
                    {method}
                  </option>
                ))}
              </select>
            </Field>
            {form.method === "Bank" ? (
              <Field label="Bank tujuan" htmlFor="withdraw-bank">
                <select
                  id="withdraw-bank"
                  value={form.bank}
                  onChange={(event) => setForm({ ...form, bank: event.target.value })}
                  aria-label="Bank tujuan"
                  className={fieldClass}
                >
                  {bankOptions.map((bank) => (
                    <option key={bank} value={bank} className="bg-ink-900">
                      {bank}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
            <Field
              label={form.method === "Bank" ? "Nomor rekening" : "Nomor tujuan"}
              htmlFor="withdraw-account"
            >
              <input
                id="withdraw-account"
                type="text"
                inputMode={form.method === "Bank" ? "numeric" : "tel"}
                value={form.account_number}
