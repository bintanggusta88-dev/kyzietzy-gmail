import { useCallback, useEffect, useState } from "react";
import { MailPlus, Plus, Trash2 } from "lucide-react";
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
  createGeneratedAccount,
  deleteGeneratedAccount,
  listGeneratedAccounts,
  type GeneratedAccount,
} from "@/data/generated";
import { supabase } from "@/lib/supabase";
import { formatDateTime } from "@/lib/format";

export default function GeneratedEmail() {
  const [emailInput, setEmailInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<GeneratedAccount[]>([]);
  const [userMap, setUserMap] = useState<Record<string, string>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listGeneratedAccounts({ status: "all", limit: 100 });
      setItems(list);
      const ids = Array.from(
        new Set(list.map((i) => i.user_id).filter((id): id is string => Boolean(id))),
      );
      if (ids.length > 0) {
        const { data } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", ids);
        const map: Record<string, string> = {};
        for (const p of (data ?? []) as {
          id: string;
          full_name: string | null;
          email: string | null;
        }[]) {
          const name = p.full_name?.trim() || "Pengguna";
          map[p.id] = p.email ? `${name} (${p.email})` : name;
        }
        setUserMap(map);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat daftar Generated Gmail.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async () => {
    const clean = emailInput.trim().toLowerCase();
    if (!clean) {
      toast.error("Masukkan alamat Gmail terlebih dahulu.");
      return;
    }
    setSaving(true);
    try {
      await createGeneratedAccount({ email: clean });
      setEmailInput("");
      toast.success(`Tugas Gmail ${clean} ditambahkan ke antrean pengguna.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan alamat Gmail.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteGeneratedAccount(id);
      toast.success("Tugas Gmail dihapus.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageMeta
        title="Generated Gmail, Admin KYZIETZY GMAIL"
        description="Tambahkan daftar tugas akun Gmail secara manual untuk diambil oleh pengguna."
      />

      <PageHeader
        title="Generated Gmail"
        description="Isi alamat Gmail tugas secara manual. Setiap email hanya dapat diambil oleh 1 pengguna."
      />

      <Card className="mb-5">
        <div className="mb-3 flex items-center gap-2">
          <MailPlus className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Tambah Tugas Gmail (Input Manual)</h2>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Field label="Alamat Gmail tugas" htmlFor="manual-gmail-input">
              <input
                id="manual-gmail-input"
                type="email"
                value={emailInput}
                onChange={(event) => setEmailInput(event.target.value)}
                placeholder="contohakun2026@gmail.com"
                className={fieldClass}
              />
            </Field>
          </div>
          <Button
            type="submit"
            loading={saving}
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Simpan tugas Gmail
          </Button>
        </form>
      </Card>

      {loading ? (
        <div className="flex min-h-[30dvh] items-center justify-center">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<MailPlus className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada tugas Gmail"
          description="Isi alamat Gmail pada formulir di atas agar pengguna dapat mengambil tugas."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card
              key={item.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-white">{item.email}</p>
                  {item.status === "available" ? (
                    <Badge tone="active">Tersedia diambil</Badge>
                  ) : item.status === "claimed" ? (
                    <Badge tone="pending">
                      Diambil: {item.user_id ? userMap[item.user_id] ?? "Pengguna" : "Pengguna"}
                    </Badge>
                  ) : (
                    <Badge tone="approved">
                      Sudah disetor · {item.user_id ? userMap[item.user_id] ?? "Pengguna" : "Pengguna"}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-white/45">
                  Dibuat {formatDateTime(item.created_at)}
                </p>
              </div>

              {item.status !== "deposited" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  loading={deletingId === item.id}
                  onClick={() => void handleDelete(item.id)}
                  icon={<Trash2 className="h-4 w-4 text-brand-soft" aria-hidden="true" />}
                >
                  Hapus
                </Button>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
