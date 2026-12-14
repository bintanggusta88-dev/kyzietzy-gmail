import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, MailPlus, RefreshCcw, Trash2, UsersRound } from "lucide-react";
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
import { listMembers, type MemberRow } from "@/data/profile";
import {
  createGeneratedAccount,
  deleteGeneratedAccount,
  generateGmailAddress,
  listGeneratedAccounts,
  type GeneratedAccount,
} from "@/data/generated";
import { formatDateTime } from "@/lib/format";

export default function GeneratedEmail() {
  const [accounts, setAccounts] = useState<GeneratedAccount[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState(generateGmailAddress());
  const [userId, setUserId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "available" | "deposited">("all");
  const [deleteTarget, setDeleteTarget] = useState<GeneratedAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, memberList] = await Promise.all([listGeneratedAccounts(), listMembers()]);
      setAccounts(list);
      setMembers(memberList);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const owners = useMemo(() => new Map(members.map((member) => [member.id, member])), [members]);
  const filtered = useMemo(
    () => (filter === "all" ? accounts : accounts.filter((account) => account.status === filter)),
    [accounts, filter],
  );
  const depositedCount = accounts.filter((account) => account.status === "deposited").length;
  const availableCount = accounts.length - depositedCount;

  const submit = async () => {
    const target = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError("Masukkan alamat Gmail yang valid.");
      return;
    }
    if (!userId) {
      setError("Pilih pengguna penerima terlebih dahulu.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createGeneratedAccount({ email: target, user_id: userId });
      toast.success("Generated Gmail disimpan");
      setEmail(generateGmailAddress());
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal menyimpan email";
      setError(
        message.toLowerCase().includes("duplicate")
          ? "Email ini sudah ada. Acak ulang atau gunakan alamat lain."
          : message,
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGeneratedAccount(deleteTarget.id);
      toast.success("Generated Gmail dihapus");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus");
    } finally {
      setDeleting(false);
    }
  };
  return (
    <>
      <PageMeta
        title="Generated Gmail, Admin KYZIETZY GMAIL"
        description="Buat dan tetapkan alamat Gmail yang harus disetor oleh setiap pengguna."
      />
      <PageHeader
        title="Generated Gmail"
        description="Admin menentukan alamat Gmail untuk setiap pengguna. Email yang tersedia akan muncul di akun pengguna dan hanya bisa disetor satu kali."
      />

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Alamat Gmail" htmlFor="generated-email" hint="Bisa diacak atau ditulis manual">
            <div className="flex gap-2">
              <input
                id="generated-email"
                type="email"
                aria-label="Alamat Gmail yang dibuat"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={fieldClass}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setEmail(generateGmailAddress())}
                icon={<RefreshCcw className="h-4 w-4" aria-hidden="true" />}
                aria-label="Acak alamat Gmail"
              >
                Acak
              </Button>
            </div>
          </Field>
          <Field label="Pengguna penerima" htmlFor="generated-user">
            <select
              id="generated-user"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              aria-label="Pengguna penerima email"
              className={fieldClass}
            >
              <option value="" className="bg-ink-900">
                Pilih pengguna
              </option>
              {members.map((member) => (
                <option key={member.id} value={member.id} className="bg-ink-900">
                  {member.email ?? member.full_name ?? member.id}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {error ? (
          <p role="alert" className="mt-3 rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
            {error}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-white/40">
            Total {accounts.length} email · {availableCount} belum disetor · {depositedCount} sudah disetor
          </p>
          <Button
            type="button"
            loading={saving}
            onClick={() => void submit()}
            icon={<MailPlus className="h-4 w-4" aria-hidden="true" />}
          >
            Simpan & buat lagi
          </Button>
        </div>
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {([
            { value: "all", label: `Semua (${accounts.length})` },
            { value: "available", label: `Belum disetor (${availableCount})` },
            { value: "deposited", label: `Sudah disetor (${depositedCount})` },
          ] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={
                filter === option.value
                  ? "rounded-xl border border-brand/40 bg-brand/15 px-3 py-1.5 text-xs font-medium text-white"
                  : "rounded-xl border border-white/10 px-3 py-1.5 text-xs text-white/55 transition hover:border-white/20 hover:text-white"
              }
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <Card className="flex h-48 items-center justify-center">
          <Spinner />
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UsersRound className="h-6 w-6" aria-hidden="true" />}
          title={filter === "all" ? "Belum ada generated Gmail" : "Tidak ada email pada filter ini"}
          description="Buat alamat Gmail pertama dan tetapkan ke pengguna agar muncul di akunnya."
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((account) => (
              <Card key={account.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium text-white">{account.email}</p>
                    <p className="mt-0.5 text-xs text-white/40">
                      {owners.get(account.user_id)?.email ?? "—"}
                    </p>
                  </div>
                  <Badge tone={account.status === "deposited" ? "approved" : "pending"}>
                    {account.status === "deposited" ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Sudah disetor
                      </>
                    ) : (
                      "Belum disetor"
                    )}
                  </Badge>
                </div>
                <p className="mt-2 text-[11px] text-white/35">
                  Dibuat {formatDateTime(account.created_at)}
                </p>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => setDeleteTarget(account)}
                  >
                    Hapus
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <div className="hidden overflow-x-auto overflow-y-hidden rounded-2xl border border-white/8 md:block">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Email</th>
                  <th scope="col" className="px-4 py-3 font-medium">Penerima</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Dibuat</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filtered.map((account) => (
                  <tr key={account.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3 font-medium text-white">{account.email}</td>
                    <td className="px-4 py-3 text-xs text-white/55">
                      {owners.get(account.user_id)?.email ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={account.status === "deposited" ? "approved" : "pending"}>
                        {account.status === "deposited" ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Sudah disetor
                          </>
                        ) : (
                          "Belum disetor"
                        )}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-white/45">
                      {formatDateTime(account.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(account)}
                      >
                        Hapus
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus generated Gmail?</DialogTitle>
            <DialogDescription className="text-white/55">
              {deleteTarget?.email} akan hilang dari akun pengguna. Email yang sudah disetor tidak
              terpengaruh pada riwayat setoran.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
              Hapus email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
