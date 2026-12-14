import { PageMeta } from "@/components/common/PageMeta";
import { AdminShell } from "@/components/generated/AdminShell";
import { RequireAdmin } from "@/components/generated/guards";

export default function AdminLayoutRoute() {
  return (
    <RequireAdmin>
      <PageMeta
        title="Panel admin KYZIETZY GMAIL"
        description="Panel operator untuk meninjau setoran, mengelola pengguna, memantau aktivitas, dan menerbitkan pengumuman."
        noindex
      />
      <AdminShell />
    </RequireAdmin>
  );
}
