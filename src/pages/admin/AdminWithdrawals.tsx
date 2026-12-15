import { useCallback, useEffect, useState } from "react";
import { Banknote, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { PageHeader } from "@/components/generated/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
} from "@/components/generated/ui";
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

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("withdrawals")
        .select("*")
        .or("is_deleted.eq.false,is_deleted.is.null")
        .order("created_at", { ascending: false });
      if (error) throw error;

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
        description="Tinjau pengajuan penarikan saldo pengguna dan konfirmasi pembayaran."
      />

      <PageHeader
        title="Konfirmasi penarikan"
        description="Kelola permintaan pencairan dana pengguna antara status Pending dan Success."
      />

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
