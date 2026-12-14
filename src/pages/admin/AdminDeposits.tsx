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
    if (!(adminNote.trim().length >= 4)) {
      setFormError("Tuliskan catatan peninjauan minimal 4 karakter agar pengguna memahami alasannya.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const result = await reviewDeposit(selected.id, decision, adminNote.trim());
      await createActivity({
        type: "review",
        title:
          decision === "approved"
            ? "Setoran disetujui"
            : decision === "reviewing"
              ? "Setoran sedang dicek"
              : "Setoran ditolak",
        description: `Setoran akun ${selected.account_email}: ${adminNote.trim()}`,
        status: decision,
        entity_type: "deposit",
        entity_id: selected.id,
        user_id: selected.user_id,
      });
      toast.success(
        decision === "approved"
          ? `Setoran disetujui, saldo pengguna bertambah ${formatRupiah(result.payout)}`
          : decision === "reviewing"
            ? "Status dikirim ke pengguna: sedang dicek"
            : "Setoran ditolak, pengguna melihat catatan Anda",
      );
      setSelected(null);
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Gagal menyimpan peninjauan";
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <PageMeta
        title="Tinjau Setoran, Panel Admin KYZIETZY GMAIL"
        description="Tinjau setoran akun Gmail pengguna, tandai sedang dicek, setujui, atau tolak beserta catatan."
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
                    <p className="break-all text-sm font-medium text-white">
                      {deposit.account_email}
                    </p>
                    <p className="mt-0.5 text-xs text-white/40">
                      {deposit.account_name ?? "Tanpa nama tampilan"}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[deposit.status]}>
                    {DEPOSIT_STATUS_LABEL[deposit.status]}
                  </Badge>
                </div>
                <p className="mt-1.5 text-[11px] text-white/40">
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
                        icon={<X className="h-4 w-4" aria-hidden="true" />}
                        onClick={() => openReview(deposit, "rejected")}
                      >
                        Tolak
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="col-span-2"
                        onClick={() => openReview(deposit, "reviewing")}
                      >
                        Sedang dicek
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="col-span-2"
                        onClick={() => openReview(deposit)}
                      >
                        Lihat rincian akun
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="col-span-2"
                      onClick={() => openReview(deposit)}
                    >
                      Detail
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto overflow-y-hidden rounded-2xl border border-white/8 md:block">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Akun</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Pemilik</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Dikirim</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {items.map((deposit) => (
                  <tr key={deposit.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{deposit.account_email}</p>
                      <p className="mt-0.5 text-xs text-white/40">
                        {deposit.account_name ?? "Tanpa nama tampilan"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/35 md:hidden">
                        {formatDateTime(deposit.created_at)}
                      </p>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-white/50 lg:table-cell">
                      {ownerOf(deposit.user_id)?.email ?? "—"}
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-white/50 md:table-cell">
                      {formatDateTime(deposit.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[deposit.status]}>
                        {DEPOSIT_STATUS_LABEL[deposit.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {deposit.status === "pending" || deposit.status === "reviewing" ? (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button size="sm" onClick={() => openReview(deposit, "approved")}>
                            Setujui
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => openReview(deposit, "rejected")}>
                            Tolak
                          </Button>
                          {deposit.status === "pending" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openReview(deposit, "reviewing")}
                            >
                              Sedang dicek
                            </Button>
                          ) : null}
                          <Button size="sm" variant="ghost" onClick={() => openReview(deposit)}>
                            Rincian
                          </Button>
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <Button size="sm" variant="outline" onClick={() => openReview(deposit)}>
                            Detail
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
            <p>{total} setoran</p>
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
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {selected?.status === "pending" || selected?.status === "reviewing"
                ? "Tinjau setoran"
                : "Detail setoran"}
            </DialogTitle>
            <DialogDescription className="text-white/50">
              Status dan catatan langsung terlihat oleh pengguna. Persetujuan menambah saldo sebesar tarif tetap {formatRupiah(rate)} per akun; status "sedang dicek" tidak mengubah saldo.
            </DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="break-all text-sm font-semibold text-white">
                    {selected.account_email}
                  </p>
                  <Badge tone={STATUS_TONE[selected.status]}>
                    {DEPOSIT_STATUS_LABEL[selected.status]}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-white/35">
                  Data pengguna tidak dapat diubah, termasuk oleh admin.
                </p>
                <p className="mt-2 text-xs text-white/45">
                  {selected.account_name ?? "Tanpa nama tampilan"}
                </p>
                <p className="mt-2 text-[11px] text-white/40">
                  Pemilik: {ownerOf(selected.user_id)?.email ?? "—"}, Dikirim{" "}
                  {formatDateTime(selected.created_at)}
                </p>
                {selected.note ? (
                  <p className="mt-3 rounded-lg border border-white/8 bg-ink-950/60 px-3 py-2 text-xs leading-relaxed text-white/60">
                    {selected.note}
                  </p>
                ) : (
                  <p className="mt-3 text-[11px] text-white/35">
                    Pengguna tidak menuliskan catatan tambahan.
                  </p>
                )}
                {selected.screenshot_url ? (
                  <a
                    href={selected.screenshot_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand hover:text-brand-soft"
                  >
                    Buka tangkapan layar akun
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="mt-3 text-[11px] text-white/35">
                    Pengguna tidak melampirkan tangkapan layar.
                  </p>
                )}
              </div>

              {selected.status === "pending" || selected.status === "reviewing" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setDecision("approved")}
                      className={
                        decision === "approved"
                          ? "flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-3 py-2.5 text-sm text-emerald-300"
                          : "flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-white/55"
                      }
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDecision("reviewing");
                        if (!adminNote.trim()) {
                          setAdminNote("Akun sedang kami cek, mohon tunggu hasilnya.");
                        }
                      }}
                      className={
                        decision === "reviewing"
                          ? "flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/10 px-2 py-2.5 text-xs text-sky-300"
                          : "flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-2 py-2.5 text-xs text-white/55"
                      }
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Dicek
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
                    label="Catatan peninjauan"
                    htmlFor="review-note"
                    hint="Wajib diisi. Terlihat langsung oleh pengguna."
                  >
                    <textarea
                      id="review-note"
                      rows={3}
                      value={adminNote}
                      onChange={(event) => setAdminNote(event.target.value)}
                      placeholder={
                        decision === "approved"
                          ? "Contoh: akun terverifikasi dan aktif."
                          : decision === "reviewing"
                            ? "Contoh: akun sedang kami cek, mohon tunggu hasilnya."
                            : "Contoh: akun tidak dapat diakses atau data belum sesuai."
                      }
                      aria-label="Catatan peninjauan"
                      className={`${fieldClass} resize-none`}
                    />
                  </Field>
                  {formError ? (
                    <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
                      {formError}
                    </p>
                  ) : null}
                  <DialogFooter className="gap-2">
                    <Button variant="ghost" onClick={() => setSelected(null)}>
                      Batal
                    </Button>
                    <Button loading={saving} onClick={() => void submitReview()}>
                      Simpan keputusan
                    </Button>
                  </DialogFooter>
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                  <p className="text-white/40">Catatan admin</p>
                  <p className="mt-1 text-white/75">{selected.admin_note ?? "—"}</p>
                  {selected.reviewed_at ? (
                    <p className="mt-2 text-[11px] text-white/35">
                      Ditinjau pada {formatDateTime(selected.reviewed_at)}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

