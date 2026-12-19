import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  Lock,
  MailPlus,
  Search,
} from "lucide-react";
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
import {
  claimGeneratedAccount,
  countAvailableGeneratedPool,
  listGeneratedAccounts,
  type GeneratedAccount,
} from "@/data/generated";
import { DEFAULT_CLOSED_MESSAGE, getPlatformSettings } from "@/data/balance";
import { createActivity } from "@/data/activities";
import { supabase } from "@/lib/supabase";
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

  const [myClaimed, setMyClaimed] = useState<GeneratedAccount[]>([]);
  const [poolCount, setPoolCount] = useState(0);
  const [completedTasksCount, setCompletedTasksCount] = useState(0);
  const [generatedLoading, setGeneratedLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selected, setSelected] = useState<GeneratedAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [depositOpen, setDepositOpen] = useState(true);
  const [closedMessage, setClosedMessage] = useState(DEFAULT_CLOSED_MESSAGE);

  const [checkerEmail, setCheckerEmail] = useState("");
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [checkerResult, setCheckerResult] = useState<{
    status: "reviewing" | "ready" | "approved" | "rejected";
    title: string;
    detail: string;
  } | null>(null);

  const [onlineUsers, setOnlineUsers] = useState(879);
  const totalWebsiteMembers = 1746;

  useEffect(() => {
    const upTimer = setInterval(() => {
      setOnlineUsers((prev) => Math.min(960, prev + 2));
    }, 10000);

    const downTimer = setInterval(() => {
      setOnlineUsers((prev) => (prev <= 830 ? 879 : prev - 5));
    }, 5000);

    return () => {
      clearInterval(upTimer);
      clearInterval(downTimer);
    };
  }, []);

  const userDisplayName = useMemo(() => {
    const p = profile as Record<string, unknown> | null;
    return (p?.display_name || p?.full_name || p?.username || "")
      .toString()
      .trim();
  }, [profile]);

  const currentTaskLimit = useMemo(() => {
    if (completedTasksCount < 2) return 2;
    return Math.min(115, Math.floor(completedTasksCount / 5) * 5 + 5);
  }, [completedTasksCount]);

  const canClaimMore = myClaimed.length < currentTaskLimit;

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
      await supabase.rpc("release_expired_generated_accounts");

      const [claimedList, availablePool, settings, totalDoneRes] = await Promise.all([
        listGeneratedAccounts({ userId: profile.id, status: "claimed" }),
        countAvailableGeneratedPool(),
        getPlatformSettings().catch(() => null),
        supabase
          .from("gmail_deposits")
          .select("id", { count: "exact", head: true })
          .eq("user_id", profile.id)
          .in("status", ["approved", "reviewing", "pending"]),
      ]);
      setMyClaimed(claimedList);
      setPoolCount(availablePool);
      setCompletedTasksCount(totalDoneRes.count ?? 0);
      if (settings) {
        setDepositOpen(settings.deposit_open);
        setClosedMessage(settings.deposit_closed_message || DEFAULT_CLOSED_MESSAGE);
      }
    } catch {
      setMyClaimed([]);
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

  const handleClaimTask = async () => {
    if (!depositOpen) {
      toast.error("Setoran sedang ditutup sementara.");
      return;
    }
    if (!canClaimMore) {
      toast.error(
        `Batas ambil tugas saat ini maksimal ${currentTaskLimit} akun. Setorkan dulu tugas yang ada!`
      );
      return;
    }
    setClaiming(true);
    try {
      const claimed = await claimGeneratedAccount();
      toast.success(`Tugas Gmail ${claimed.email} berhasil diambil khusus untuk Anda!`);
      await loadGenerated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengambil tugas Gmail.");
    } finally {
      setClaiming(false);
    }
  };
  const handleCopyEmail = async (account: GeneratedAccount) => {
    try {
      await navigator.clipboard.writeText(account.email);
      setCopiedId(account.id);
      toast.success("Alamat Gmail disalin!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.info(account.email);
    }
  };

  const handleCheckGmail = async (targetEmail?: string) => {
    const emailToCheck = (targetEmail ?? checkerEmail).trim().toLowerCase();
    if (!emailToCheck) {
      toast.error("Masukkan alamat Gmail yang ingin dicek.");
      return;
    }

    setCheckerEmail(emailToCheck);
    setCheckingEmail(true);
    setCheckerResult(null);

    try {
      const { data: existingDeposit } = await supabase
        .from("gmail_deposits")
        .select("status, admin_note")
        .eq("account_email", emailToCheck)
        .maybeSingle();

      if (existingDeposit) {
        const st = existingDeposit.status as DepositStatus;
        if (st === "approved") {
          setCheckerResult({
            status: "approved",
            title: "✅ Sudah Disetujui Admin",
            detail: `Email ${emailToCheck} sudah berhasil disetor dan disetujui.`,
          });
        } else if (st === "rejected") {
          setCheckerResult({
            status: "rejected",
            title: "❌ Setoran Ditolak",
            detail: existingDeposit.admin_note || `Email ${emailToCheck} ditolak oleh admin.`,
          });
        } else {
          setCheckerResult({
            status: "reviewing",
            title: "⏳ Otomatis Sedang Dicek Admin",
            detail: `Email ${emailToCheck} sudah masuk antrean dan sedang dicek admin.`,
          });
        }
      } else {
        setCheckerResult({
          status: "ready",
          title: "📋 Belum Disetor",
          detail: `Email ${emailToCheck} belum masuk daftar setoran. Pastikan akun sudah dibuat lalu tekan Setorkan.`,
        });
      }
    } catch {
      toast.error("Terjadi kesalahan saat mengecek Gmail.");
    } finally {
      setCheckingEmail(false);
    }
  };

  const submit = async () => {
    if (!selected) return;
    if (!depositOpen) {
      toast.error("Setoran sedang ditutup sementara.");
      setSelected(null);
      return;
    }

    if (!userDisplayName) {
      toast.error("Atur Nama Tampilan Anda terlebih dahulu di halaman Profil sebelum menyetor!");
      setSelected(null);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createDeposit({
        account_email: selected.email,
        generated_account_id: selected.id,
      });

      await supabase
        .from("gmail_deposits")
        .update({
          status: "reviewing",
          admin_note: "Sedang dicek oleh admin.",
        })
        .eq("id", created.id);

      await createActivity({
        type: "deposit",
        title: "Sedang dicek admin",
        description: `Akun ${selected.email} dikirim dan otomatis masuk antrean sedang dicek admin.`,
      });

      toast.success("Setoran terkirim! Status otomatis: Sedang dicek admin.");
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
        description="Ambil tugas Generated Gmail eksklusif, setorkan akun Gmail, dan pantau status peninjauan."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <PageHeader title="Setoran Gmail" />

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/[0.1] px-2.5 py-1.5 text-xs font-semibold text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span>Online {onlineUsers}</span>
          </div>

          <div className="rounded-xl border border-brand/30 bg-brand/[0.12] px-2.5 py-1.5 text-xs font-semibold text-brand-soft">
            Pengguna Website {totalWebsiteMembers} MEMBER
          </div>
        </div>
      </div>

      {!depositOpen ? (
        <div className="mb-4 rounded-2xl border border-brand/40 bg-brand/[0.12] p-4 text-sm leading-relaxed text-white">
          <div className="flex items-center gap-2 font-semibold text-brand-soft">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Informasi Setoran</span>
          </div>
          <p className="mt-2 whitespace-pre-line text-white/90">{closedMessage}</p>
        </div>
      ) : null}

      <div className="mb-4 rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] p-4 text-xs leading-relaxed text-white/85">
        <p className="text-sm font-semibold text-amber-300">RULES PENTING‼️</p>
        <p className="mt-1.5 font-medium text-white">🔑 Wajib Untuk Gmail Yang Disetor:</p>
        <p className="mt-1 font-mono text-sm font-semibold text-emerald-300">✅=goldacok</p>
        <p className="mt-1.5 text-white/70">
          Pastikan setiap Gmail menggunakan Password di atas. Gmail dengan Password berbeda akan ditolak.
        </p>
      </div>

      {!userDisplayName ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/40 bg-rose-400/[0.12] px-3.5 py-2.5 text-xs text-rose-200">
          <span>
            ⚠️ Anda belum mengatur <strong>Nama Tampilan</strong>. Wajib isi Nama Tampilan sebelum menyetor Gmail.
          </span>
          <Link to="/profil" className="font-semibold underline hover:text-white">
            Atur di Profil
          </Link>
        </div>
      ) : null}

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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <MailPlus className="h-4 w-4 text-brand" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">Generated email (Tugas Eksklusif)</h2>
            </div>
            <p className="mt-1 text-xs text-white/50">
              Ambil tugas Gmail, buat akun Gmail-nya terlebih dahulu, lalu tekan Setorkan.
            </p>
          </div>
          {depositOpen ? (
            <div className="flex flex-col items-end gap-1">
              <Button
                type="button"
                size="sm"
                loading={claiming}
                disabled={poolCount === 0 || !canClaimMore}
                onClick={() => void handleClaimTask()}
                icon={<MailPlus className="h-4 w-4" aria-hidden="true" />}
                className="w-full shrink-0 sm:w-auto"
              >
                {!canClaimMore
                  ? `Batas tugas penuh (${myClaimed.length}/${currentTaskLimit})`
                  : poolCount > 0
                    ? `Ambil tugas Gmail (${poolCount})`
                    : "Stok tugas habis"}
              </Button>
              <span className="text-[11px] text-white/50">
                Kuota Anda: {myClaimed.length} / {currentTaskLimit} tugas (Selesai: {completedTasksCount})
              </span>
            </div>
          ) : null}
        </div>

        {!depositOpen ? (
          <p className="mt-3 rounded-xl border border-dashed border-brand/30 bg-brand/[0.05] px-3 py-5 text-center text-xs text-white/75">
            Setoran sedang ditutup sementara oleh admin.
          </p>
        ) : generatedLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Spinner />
          </div>
        ) : myClaimed.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-xs text-white/45">
            {poolCount > 0
              ? `Tersedia ${poolCount} tugas Gmail. Tekan tombol "Ambil tugas Gmail" di atas untuk mengklaim email khusus Anda.`
              : "Belum ada stok tugas Gmail dari admin. Silakan tunggu admin menambahkan tugas."}
          </p>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {myClaimed.map((account) => (
              <div
                key={account.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/[0.05] px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{account.email}</p>
                  <p className="mt-0.5 text-[11px] text-emerald-300">
                    Terkunci khusus Anda · Setor dalam 24 jam sebelum tugas di-reset otomatis
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleCopyEmail(account)}
                    aria-label="Salin email"
                  >
                    {copiedId === account.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleCheckGmail(account.email)}
                  >
                    Cek
                  </Button>
                  <Button size="sm" onClick={() => setSelected(account)}>
                    Setorkan
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mb-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Cek Status Gmail (Checker)</h2>
        </div>
        <p className="mt-1 text-xs text-white/50">
          Cek apakah akun Gmail sudah masuk antrean sedang dicek admin atau belum disetor.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleCheckGmail();
          }}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="email"
            value={checkerEmail}
            onChange={(e) => setCheckerEmail(e.target.value)}
            placeholder="Masukkan alamat @gmail.com..."
            className={`${fieldClass} flex-1`}
          />
          <Button
            type="submit"
            size="sm"
            loading={checkingEmail}
            className="shrink-0"
          >
            Cek Gmail
          </Button>
        </form>

        {checkerResult ? (
          <div
            className={`mt-3 rounded-xl border p-3 text-xs ${
              checkerResult.status === "rejected"
                ? "border-rose-400/30 bg-rose-400/[0.08] text-rose-200"
                : checkerResult.status === "reviewing"
                  ? "border-amber-400/30 bg-amber-400/[0.08] text-amber-200"
                  : "border-emerald-400/30 bg-emerald-400/[0.08] text-emerald-200"
            }`}
          >
            <p className="font-semibold">{checkerResult.title}</p>
            <p className="mt-1 opacity-85">{checkerResult.detail}</p>
          </div>
        ) : null}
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
              : "Ambil tugas Gmail di atas, buat akunnya, lalu setorkan untuk mulai mengumpulkan saldo."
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
                  <tr key={deposit.id} className="bg-white/[0.01] transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{deposit.account_email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-white/50">{formatDate(deposit.created_at)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[deposit.status]}>
                        {DEPOSIT_STATUS_LABEL[deposit.status]}
                      </Badge>
                      {deposit.status === "approved" && deposit.payout_amount > 0 ? (
                        <p className="mt-1 text-[11px] text-emerald-300">
                          +{formatRupiah(deposit.payout_amount)}
                        </p>
                      ) : null}
                    </td>
                    <td className="max-w-[260px] px-4 py-3 text-xs text-white/50">
                      <span className="line-clamp-2">{deposit.admin_note ?? "—"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((deposit) => (
              <Card key={deposit.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 truncate text-sm font-medium text-white">
                    {deposit.account_email}
                  </p>
                  <Badge tone={STATUS_TONE[deposit.status]}>
                    {DEPOSIT_STATUS_LABEL[deposit.status]}
                  </Badge>
                </div>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-white/40">Dikirim</dt>
                    <dd className="text-white/65">{formatDateTime(deposit.created_at)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-white/40">Catatan admin</dt>
                    <dd className="max-w-[62%] text-right text-white/65">{deposit.admin_note ?? "—"}</dd>
                  </div>
                  {deposit.status === "approved" && deposit.payout_amount > 0 ? (
                    <div className="flex justify-between gap-2">
                      <dt className="text-white/40">Saldo masuk</dt>
                      <dd className="text-emerald-300">+{formatRupiah(deposit.payout_amount)}</dd>
                    </div>
                  ) : null}
                </dl>
              </Card>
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
                aria-label="Halaman sebelumnya"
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
                aria-label="Halaman berikutnya"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Setorkan email ini?</DialogTitle>
            <DialogDescription className="text-white/55">
              Pastikan akun <span className="font-medium text-white">{selected?.email}</span> sudah
              Anda buat dan menggunakan password{" "}
              <span className="font-mono font-semibold text-emerald-300">goldacok</span>. Setelah
              dikirim, status otomatis masuk antrean sedang dicek admin.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => setSelected(null)}>
              Batal
            </Button>
            <Button type="button" loading={submitting} onClick={() => void submit()}>
              Kirim setoran
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
