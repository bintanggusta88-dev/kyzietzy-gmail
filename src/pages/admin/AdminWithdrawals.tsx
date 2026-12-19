import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Banknote,
  CheckCircle2,
  Clock,
  Megaphone,
  Power,
  Save,
  Send,
  ShieldCheck,
  UserX,
} from "lucide-react";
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
  owner_name?: string;
}

interface ManagedUser {
  id: string;
  full_name: string;
  account_status: "active" | "suspended";
}

type TabKey = "pending" | "success";

export default function AdminWithdrawals() {
  const [tab, setTab] = useState<TabKey>("pending");
  const [items, setItems] = useState<WithdrawalItem[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [blockingUserId, setBlockingUserId] = useState<string | null>(null);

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
      const [settings, wdRes, profRes, userSettingsRes] = await Promise.all([
        getPlatformSettings().catch(() => null),
        supabase
          .from("withdrawals")
          .select("*")
          .or("is_deleted.eq.false,is_deleted.is.null")
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select("id, full_name, role")
          .order("created_at", { ascending: false }),
        supabase.from("user_settings").select("user_id, account_status"),
      ]);
      if (wdRes.error) throw wdRes.error;

      if (settings) {
        setRateInput(String(settings.rate_per_account));
        setMinInput(String(settings.min_withdrawal));
        setWithdrawalOpen(settings.withdrawal_open);
        setDepositOpen(settings.deposit_open);
      }

      const statusMap = new Map<string, "active" | "suspended">();
      for (const s of (userSettingsRes.data ?? []) as {
        user_id: string;
        account_status?: string | null;
      }[]) {
        statusMap.set(s.user_id, s.account_status === "suspended" ? "suspended" : "active");
      }

      const nameMap = new Map<string, string>();
      const managedList: ManagedUser[] = [];
      for (const p of (profRes.data ?? []) as {
        id: string;
        full_name: string | null;
        role: string | null;
      }[]) {
        const display =
          p.full_name && p.full_name.trim() ? p.full_name.trim() : "Nama Akun Belum Diatur";
        nameMap.set(p.id, display);
        if (p.role !== "admin") {
          managedList.push({
            id: p.id,
            full_name: display,
            account_status: statusMap.get(p.id) ?? "active",
          });
        }
      }
      setUsers(managedList);

      const rows = (wdRes.data ?? []) as WithdrawalItem[];
      setItems(
        rows.map((r) => ({
          ...r,
          amount: Number(r.amount ?? 0),
          owner_name: nameMap.get(r.user_id) ?? "Nama Akun Belum Diatur",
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
      toast.success("Pengumuman harian terkirim (otomatis hilang setelah 24 jam).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim pengumuman.");
    } finally {
      setSendingAnn(false);
    }
  };

  const toggleBlockUser = async (user: ManagedUser) => {
    const nextStatus = user.account_status === "suspended" ? "active" : "suspended";
    setBlockingUserId(user.id);
    try {
      const { error } = await supabase
        .from("user_settings")
        .upsert({ user_id: user.id, account_status: nextStatus }, { onConflict: "user_id" });
      if (error) throw error;

      if (nextStatus === "suspended") {
        await supabase
          .from("withdrawals")
          .update({
            status: "rejected",
            admin_note: "Ditolak otomatis: Akun diblokir (setor akun Gmail belum dibuat).",
            processed_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
          .in("status", ["pending", "processing"]);
      }

      toast.success(
        nextStatus === "suspended"
          ? `Akun ${user.full_name} berhasil di-BAN & penarikan pending ditolak.`
          : `Ban akun ${user.full_name} telah dibuka (Unban).`,
      );
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status ban pengguna.");
    } finally {
      setBlockingUserId(null);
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
        description="Atur tarif setoran, kirim pengumuman harian, kelola room ban pengguna, dan konfirmasi penarikan saldo."
      />

      <PageHeader
        title="Konfirmasi penarikan"
        description="Atur tarif akun, kirim pengumuman harian (24 jam), dan kelola pencairan dana serta room ban pengguna."
      />

      <Card className="mb-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Buat Pengumuman Harian</h2>
          </div>
          <span className="text-[11px] text-white/45">Otomatis hilang setelah 24 jam</span>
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
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        <div>
          <div className="mb-4 flex gap-2">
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
                <Card
                  key={item.id}
                  className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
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
                      Pemilik: {item.owner_name} · Diajukan {formatDate(item.created_at)}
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
        </div>

        <Card className="space-y-3 border-brand/35 bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <UserX className="h-4 w-4 text-brand" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">Room Khusus Ban Pengguna</h2>
            </div>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/70">
              {users.length} Akun
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-white/55">
            Khusus mem-ban akun pengguna yang menyetor akun Gmail belum dibuat (penarikan Pending
            miliknya otomatis ditolak).
          </p>

          {loading ? (
            <div className="flex h-24 items-center justify-center">
              <Spinner />
            </div>
          ) : users.length === 0 ? (
            <p className="py-4 text-center text-xs text-white/45">
              Belum ada akun pengguna terdaftar.
            </p>
          ) : (
            <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
              {users.map((u) => {
                const isBanned = u.account_status === "suspended";
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-ink-900/75 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{u.full_name}</p>
                      <p className="mt-0.5 text-[11px]">
                        <span className={isBanned ? "text-brand-soft" : "text-emerald-300"}>
                          {isBanned ? "Status: Ter-Ban" : "Status: Aktif"}
                        </span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={isBanned ? "outline" : "danger"}
                      loading={blockingUserId === u.id}
                      onClick={() => void toggleBlockUser(u)}
                      icon={
                        isBanned ? (
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        )
                      }
                    >
                      {isBanned ? "Unban" : "Ban"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
