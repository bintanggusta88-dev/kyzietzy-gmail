import { useCallback, useEffect, useState } from "react";
import { Banknote, CheckCircle2, Clock, Megaphone, Power, Save, Send } from "lucide-react";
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
  DEFAULT_CLOSED_MESSAGE,
  getPlatformSettings,
  updatePlatformSettings,
} from "@/data/balance";
import { supabase } from "@/lib/supabase";
import { formatDate, formatRupiah } from "@/lib/format";

interface WithdrawalItem {
  id: string;
  user_id: string;
  amount: number;
  bank_name: string;
  account_number: string;
  account_holder: string;
  status: string;
  admin_note: string | null;
  created_at: string;
  user_email?: string;
}

type TabKey = "pending" | "success";

export default function AdminWithdrawals() {
  const [tab, setTab] = useState<TabKey>("pending");
  const [items, setItems] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rateInput, setRateInput] = useState("5200");
  const [minInput, setMinInput] = useState("1200");
  const [withdrawalOpen, setWithdrawalOpen] = useState(true);
  const [depositOpen, setDepositOpen] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [annTitle, setAnnTitle] = useState("Pengumuman Harian");
  const [annBody, setAnnBody] = useState("");
  const [sendingAnn, setSendingAnn] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [settings, { data, error }] = await Promise.all([
        getPlatformSettings().catch(() => null),
        supabase
          .from("withdrawals")
          .select("*")
          .or("is_deleted.eq.false,is_deleted.is.null")
          .order("created_at", { ascending: false }),
      ]);
      if (error) throw error;

      if (settings) {
        setRateInput(String(settings.rate_per_account));
        setMinInput(String(settings.min_withdrawal));
        setWithdrawalOpen(settings.withdrawal_open);
        setDepositOpen(settings.deposit_open);
      }

      const rows = (data ?? []) as WithdrawalItem[];
      const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
      const emailMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, email")
          .in("id", userIds);
        for (const p of (profiles ?? []) as { id: string; email: string | null }[]) {
          if (p.email) emailMap.set(p.id, p.email);
        }
      }

      setItems(
        rows.map((r) => ({
          ...r,
          amount: Number(r.amount ?? 0),
          user_email: emailMap.get(r.user_id) ?? "Pengguna",
        })),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat data penarikan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveControls = async (nextWithdrawal = withdrawalOpen, nextDeposit = depositOpen) => {
    const rate = Number(rateInput);
    const min = Number(minInput);
    if (!Number.isFinite(rate) || rate < 0) {
      toast.error("Nominal tarif tidak valid.");
      return;
    }
    if (!Number.isFinite(min) || min < 0) {
      toast.error("Nominal minimal penarikan tidak valid.");
      return;
    }
    setSavingSettings(true);
    try {
      await updatePlatformSettings(rate, min, {
        withdrawal_open: nextWithdrawal,
        deposit_open: nextDeposit,
        deposit_closed_message: DEFAULT_CLOSED_MESSAGE,
      });
      setWithdrawalOpen(nextWithdrawal);
      setDepositOpen(nextDeposit);
      toast.success("Pengaturan tarif & status sistem disimpan.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSavingSettings(false);
    }
  };

  const sendAnnouncement = async () => {
    const title = annTitle.trim() || "Pengumuman Harian";
    const body = annBody.trim();
    if (!body) {
      toast.error("Tulis isi pengumuman terlebih dahulu.");
      return;
    }
    setSendingAnn(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const { error } = await supabase.from("announcements").insert({
        title,
        body,
        created_by: authData.user?.id ?? null,
        is_deleted: false,
      });
      if (error) throw error;
      setAnnBody("");
      toast.success("Pengumuman harian berhasil dikirim ke seluruh pengguna!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim pengumuman.");
    } finally {
      setSendingAnn(false);
    }
  };

  const markSuccess = async (item: WithdrawalItem) => {
    setBusyId(item.id);
    try {
      const { error } = await supabase
        .from("withdrawals")
        .update({
          status: "paid",
          admin_note: "Pembayaran telah berhasil dikirim oleh admin.",
          processed_at: new Date().toISOString(),
        })
        .eq("id", item.id);
      if (error) throw error;
      toast.success(`Penarikan ${formatRupiah(item.amount)} ditandai Success.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memproses konfirmasi.");
    } finally {
      setBusyId(null);
    }
  };

  const pendingItems = items.filter((i) => i.status === "pending" || i.status === "processing");
  const successItems = items.filter((i) => i.status === "paid" || i.status === "success");
  const visible = tab === "pending" ? pendingItems : successItems;

  return (
    <>
      <PageMeta
        title="Konfirmasi Penarikan, Admin KYZIETZY GMAIL"
        description="Atur tarif setoran, kirim pengumuman harian, dan konfirmasi penarikan saldo pengguna."
      />

      <PageHeader
        title="Konfirmasi penarikan"
        description="Atur tarif akun, kontrol ON/OFF sistem, kirim pengumuman harian, dan konfirmasi pencairan."
      />

      <Card className="mb-5 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Buat Pengumuman Harian</h2>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendAnnouncement();
          }}
          className="space-y-3"
        >
          <Field label="Judul pengumuman" htmlFor="ann-title">
            <input
              id="ann-title"
              type="text"
              value={annTitle}
              onChange={(event) => setAnnTitle(event.target.value)}
              placeholder="Pengumuman Harian"
              className={fieldClass}
            />
          </Field>
          <Field label="Isi pengumuman untuk seluruh pengguna" htmlFor="ann-body">
            <textarea
              id="ann-body"
              rows={3}
              value={annBody}
              onChange={(event) => setAnnBody(event.target.value)}
              placeholder="Tulis informasi harian untuk semua pengguna di sini..."
              className={`${fieldClass} min-h-[84px] py-2.5`}
            />
          </Field>
          <Button
            type="submit"
            loading={sendingAnn}
            icon={<Send className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Kirim Pengumuman
          </Button>
        </form>
      </Card>

      <Card className="mb-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">Status Penarikan Saldo</p>
              <p className="mt-0.5 text-[11px] text-white/50">
                {withdrawalOpen ? "ON · Pengguna bisa tarik saldo" : "OFF · Penarikan ditutup sementara"}
              </p>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => void saveControls(!withdrawalOpen, depositOpen)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                withdrawalOpen
                  ? "bg-emerald-500 text-ink-950"
                  : "border border-brand/40 bg-brand/15 text-brand-soft"
              }`}
            >
              <Power className="h-3.5 w-3.5" aria-hidden="true" />
              {withdrawalOpen ? "ON" : "OFF"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">Status Setoran Gmail</p>
              <p className="mt-0.5 text-[11px] text-white/50">
                {depositOpen ? "ON · Setoran dibuka" : "OFF · Target client tercapai"}
              </p>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => void saveControls(withdrawalOpen, !depositOpen)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                depositOpen
                  ? "bg-emerald-500 text-ink-950"
                  : "border border-brand/40 bg-brand/15 text-brand-soft"
              }`}
            >
              <Power className="h-3.5 w-3.5" aria-hidden="true" />
              {depositOpen ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void saveControls(withdrawalOpen, depositOpen);
          }}
          className="grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <Field label="Tarif per akun disetujui (Rp)" htmlFor="admin-rate">
            <input
              id="admin-rate"
              type="number"
              min={0}
              step={100}
              value={rateInput}
              onChange={(event) => setRateInput(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Minimal penarikan (Rp)" htmlFor="admin-min-wd">
            <input
              id="admin-min-wd"
              type="number"
              min={0}
              step={100}
              value={minInput}
              onChange={(event) => setMinInput(event.target.value)}
              className={fieldClass}
            />
          </Field>
          <Button
            type="submit"
            loading={savingSettings}
            icon={<Save className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Simpan tarif
          </Button>
        </form>
      </Card>

      <div className="mb-5 flex gap-2">
        <button
          type="button"
          onClick={() => setTab("pending")}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition ${
            tab === "pending"
              ? "border-brand bg-brand/15 text-white"
              : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
          }`}
        >
          Pending
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
            {pendingItems.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab("success")}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition ${
            tab === "success"
              ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
              : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
          }`}
        >
          Success
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
            {successItems.length}
          </span>
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-[30dvh] items-center justify-center">
          <Spinner />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Banknote className="h-5 w-5" aria-hidden="true" />}
          title={
            tab === "pending"
              ? "Tidak ada penarikan Pending"
              : "Belum ada penarikan Success"
          }
          description={
            tab === "pending"
              ? "Semua pengajuan penarikan pengguna sudah diproses."
              : "Riwayat pencairan yang sudah dikonfirmasi akan tampil di sini."
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <Card key={item.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-white">
                    {formatRupiah(item.amount)}
                  </span>
                  <Badge tone={tab === "pending" ? "pending" : "approved"}>
                    {tab === "pending" ? "Pending" : "Success"}
                  </Badge>
                </div>
                <p className="text-xs text-white/75">
                  {item.bank_name} · <span className="font-mono">{item.account_number}</span> a.n.{" "}
                  <span className="font-medium text-white">{item.account_holder}</span>
                </p>
                <p className="text-[11px] text-white/45">
                  Pengguna: {item.user_email} · Diajukan {formatDate(item.created_at)}
                </p>
              </div>

              {tab === "pending" ? (
                <Button
                  type="button"
                  loading={busyId === item.id}
                  onClick={() => void markSuccess(item)}
                  icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                  className="w-full sm:w-auto"
                >
                  Konfirmasi Success
                </Button>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Terbayar
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
