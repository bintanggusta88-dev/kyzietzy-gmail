import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, ShieldX, UsersRound } from "lucide-react";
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
  listMembers,
  setAccountStatus,
  type MemberRow,
  type UserRole,
} from "@/data/profile";
import { createActivity } from "@/data/activities";
import { formatDate, formatRupiah } from "@/lib/format";

export default function AdminUsers() {
  const { profile } = useAuth();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [statusTarget, setStatusTarget] = useState<MemberRow | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMembers(await listMembers());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memuat pengguna");
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return members.filter((member) => {
      const matchesKeyword =
        !keyword ||
        (member.full_name ?? "").toLowerCase().includes(keyword) ||
        (member.email ?? "").toLowerCase().includes(keyword);
      const matchesRole = roleFilter === "all" || member.role === roleFilter;
      const matchesStatus = statusFilter === "all" || member.account_status === statusFilter;
      return matchesKeyword && matchesRole && matchesStatus;
    });
  }, [members, search, roleFilter, statusFilter]);

  const applyStatus = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.account_status === "active" ? "suspended" : "active";
    setWorking(true);
    try {
      await setAccountStatus(statusTarget.id, nextStatus);
      await createActivity({
        type: "account",
        title: nextStatus === "suspended" ? "Akun ditangguhkan" : "Akun diaktifkan",
        description: `Status akun ${statusTarget.email ?? statusTarget.full_name ?? "pengguna"} diubah menjadi ${nextStatus === "suspended" ? "ditangguhkan" : "aktif"}.`,
        user_id: statusTarget.id,
        entity_type: "account",
        entity_id: statusTarget.id,
      });
      toast.success(nextStatus === "suspended" ? "Akun ditangguhkan" : "Akun diaktifkan");
      setStatusTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengubah status akun");
    } finally {
      setWorking(false);
    }
  };
  return (
    <>
      <PageMeta
        title="Kelola Pengguna, Panel Admin KYZIETZY GMAIL"
        description="Lihat daftar pengguna, jumlah setoran, peran, dan status akun pada panel admin KYZIETZY GMAIL."
      />
      <PageHeader
        title="Pengguna"
        description="Peran administrator dikunci ke akun pemilik. Anda dapat menangguhkan atau mengaktifkan kembali akun pengguna."
      />

      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau email"
              aria-label="Cari pengguna"
              className={`${fieldClass} pl-10`}
            />
          </div>
          <div>
            <label htmlFor="user-role-filter" className="sr-only">
              Filter peran
            </label>
            <select
              id="user-role-filter"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as "all" | UserRole)}
              className={fieldClass}
            >
              <option value="all" className="bg-ink-900">Semua peran</option>
              <option value="admin" className="bg-ink-900">Administrator</option>
              <option value="user" className="bg-ink-900">Pengguna</option>
            </select>
          </div>
          <div>
            <label htmlFor="user-status-filter" className="sr-only">
              Filter status
            </label>
            <select
              id="user-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | "active" | "suspended")}
              className={fieldClass}
            >
              <option value="all" className="bg-ink-900">Semua status</option>
              <option value="active" className="bg-ink-900">Aktif</option>
              <option value="suspended" className="bg-ink-900">Ditangguhkan</option>
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UsersRound className="h-6 w-6" aria-hidden="true" />}
          title="Tidak ada pengguna yang cocok"
          description="Ubah kata kunci atau filter peran/status untuk melihat pengguna lain."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch("");
                setRoleFilter("all");
                setStatusFilter("all");
              }}
            >
              Reset filter
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto overflow-y-hidden rounded-2xl border border-white/8">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="bg-white/[0.04] text-[11px] uppercase tracking-[0.1em] text-white/45">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Pengguna</th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Bergabung</th>
                <th scope="col" className="px-4 py-3 font-medium">Setoran</th>
                <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Saldo</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {filtered.map((member) => {
                const isSelf = member.id === profile?.id;
                return (
                  <tr key={member.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">
                        {member.full_name ?? "Tanpa nama"}
                        {isSelf ? <span className="ml-2 text-[11px] text-white/35">(Anda)</span> : null}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-white/40">{member.email ?? "—"}</p>
                      <div className="mt-1 md:hidden">
                        <Badge tone={member.role === "admin" ? "admin" : "user"}>
                          {member.role === "admin" ? "Administrator" : "Pengguna"}
                        </Badge>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-white/45 md:table-cell">
                      {formatDate(member.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-white/60">
                      {member.deposits_total}
                      {member.deposits_pending > 0 ? (
                        <span className="ml-1 text-amber-300">({member.deposits_pending} menunggu)</span>
                      ) : null}
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-white/60 lg:table-cell">
                      {formatRupiah(member.balance)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge tone={member.account_status === "suspended" ? "suspended" : "active"}>
                          {member.account_status === "suspended" ? "Ditangguhkan" : "Aktif"}
                        </Badge>
                        <span className="hidden text-[11px] text-white/40 md:inline">
                          {member.role === "admin" ? "Administrator" : "Pengguna"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setStatusTarget(member)}
                          className="rounded-lg border border-white/10 p-1.5 text-white/60 transition hover:border-brand/40 hover:text-brand disabled:opacity-30"
                          aria-label={`Ubah status akun ${member.email ?? member.full_name ?? "pengguna"}`}
                        >
                          {member.account_status === "active" ? (
                            <ShieldX className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!statusTarget} onOpenChange={(open) => !open && setStatusTarget(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {statusTarget?.account_status === "active" ? "Tangguhkan akun?" : "Aktifkan akun?"}
            </DialogTitle>
            <DialogDescription className="text-white/55">
              {statusTarget?.account_status === "active"
                ? "Akun tidak dapat mengakses ruang kerja dan panel admin sampai diaktifkan kembali. Data setoran tetap tersimpan."
                : "Akun akan kembali dapat masuk dan mengelola setorannya."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setStatusTarget(null)}>
              Batal
            </Button>
            <Button
              variant={statusTarget?.account_status === "active" ? "danger" : "primary"}
              loading={working}
              onClick={() => void applyStatus()}
            >
              {statusTarget?.account_status === "active" ? "Tangguhkan" : "Aktifkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
