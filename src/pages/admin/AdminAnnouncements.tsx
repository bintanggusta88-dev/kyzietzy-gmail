import { useCallback, useEffect, useState } from "react";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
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
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  updateAnnouncement,
  type Announcement,
} from "@/data/announcements";
import { createActivity } from "@/data/activities";
import { formatDateTime } from "@/lib/format";

export default function AdminAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listAnnouncements());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat pengumuman");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setBody("");
    setPublished(true);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditing(item);
    setTitle(item.title);
    setBody(item.body);
    setPublished(item.published);
    setError(null);
    setFormOpen(true);
  };

  const submit = async () => {
    if (!(title.trim().length >= 3)) {
      setError("Judul pengumuman minimal 3 karakter.");
      return;
    }
    if (!(body.trim().length >= 10)) {
      setError("Isi pengumuman minimal 10 karakter.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await updateAnnouncement(editing.id, {
          title: title.trim(),
          body: body.trim(),
          published,
        });
        await createActivity({
          type: "announcement",
          title: "Pengumuman diperbarui",
          description: `Pengumuman "${title.trim()}" diperbarui.`,
          status: published ? "approved" : "pending",
          entity_type: "announcement",
          entity_id: editing.id,
        });
        toast.success("Pengumuman diperbarui");
      } else {
        const created = await createAnnouncement({
          title: title.trim(),
          body: body.trim(),
          published,
        });
        await createActivity({
          type: "announcement",
          title: "Pengumuman baru",
          description: `Pengumuman "${title.trim()}" ${published ? "diterbitkan" : "disimpan sebagai draf"}.`,
          status: published ? "approved" : "pending",
          entity_type: "announcement",
          entity_id: created.id,
        });
        toast.success("Pengumuman dibuat");
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal menyimpan pengumuman";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };
  const togglePublished = async (item: Announcement) => {
    try {
      await updateAnnouncement(item.id, { published: !item.published });
      await createActivity({
        type: "announcement",
        title: item.published ? "Pengumuman dihentikan" : "Pengumuman diterbitkan",
        description: `Status terbit pengumuman "${item.title}" diubah.`,
        status: !item.published ? "approved" : "pending",
        entity_type: "announcement",
        entity_id: item.id,
      });
      toast.success(item.published ? "Pengumuman dihentikan" : "Pengumuman diterbitkan");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status pengumuman");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAnnouncement(deleteTarget.id);
      toast.success("Pengumuman dihapus");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus pengumuman");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Pengumuman, Panel Admin KYZIETZY GMAIL"
        description="Buat, ubah, terbitkan, atau hentikan pengumuman yang tampil pada dashboard pengguna KYZIETZY GMAIL."
      />
      <PageHeader
        title="Pengumuman"
        description="Pengumuman terbit langsung terlihat pada dashboard seluruh pengguna."
        actions={<Button onClick={openCreate} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>Buat pengumuman</Button>}
      />

      {loading ? (
        <Card className="flex h-56 items-center justify-center">
          <Spinner />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" aria-hidden="true" />}
          title="Belum ada pengumuman"
          description="Buat pengumuman pertama untuk memberi tahu pengguna tentang perubahan penting."
          action={<Button size="sm" onClick={openCreate}>Buat pengumuman</Button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                    <Badge tone={item.published ? "approved" : "neutral"}>
                      {item.published ? "Terbit" : "Draf"}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/50">{item.body}</p>
                  <p className="mt-2 text-[11px] text-white/35">
                    Dibuat {formatDateTime(item.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => void togglePublished(item)}>
                    {item.published ? "Hentikan" : "Terbitkan"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="rounded-lg border border-white/10 p-1.5 text-white/60 transition hover:border-brand/40 hover:text-white"
                    aria-label={`Ubah pengumuman ${item.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="rounded-lg border border-white/10 p-1.5 text-white/60 transition hover:border-brand/40 hover:text-brand"
                    aria-label={`Hapus pengumuman ${item.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Ubah pengumuman" : "Buat pengumuman"}</DialogTitle>
            <DialogDescription className="text-white/50">
              Pengumuman yang ditandai terbit akan tampil langsung di dashboard semua pengguna.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <Field label="Judul" htmlFor="announcement-title">
              <input
                id="announcement-title"
                type="text"
                aria-label="Judul pengumuman"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Contoh: Jadwal peninjauan setoran"
                className={fieldClass}
              />
            </Field>
            <Field label="Isi pengumuman" htmlFor="announcement-body">
              <textarea
                id="announcement-body"
                rows={5}
                aria-label="Isi pengumuman"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Tuliskan informasi singkat dan jelas untuk pengguna."
                className={`${fieldClass} resize-none`}
              />
            </Field>
            <label className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-3 text-xs text-white/65">
              <input
                type="checkbox"
                aria-label="Terbitkan sekarang"
                checked={published}
                onChange={(event) => setPublished(event.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-transparent accent-[#FF1010]"
              />
              Terbitkan sekarang
            </label>
            {error ? (
              <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
                {error}
              </p>
            ) : null}
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {editing ? "Simpan perubahan" : "Buat pengumuman"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="border-white/10 bg-ink-900 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus pengumuman?</DialogTitle>
            <DialogDescription className="text-white/55">
              "{deleteTarget?.title}" tidak akan tampil lagi pada dashboard pengguna.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
              Hapus pengumuman
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
