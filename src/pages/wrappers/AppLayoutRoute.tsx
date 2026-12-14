import { PageMeta } from "@/components/common/PageMeta";
import { AppShell } from "@/components/generated/AppShell";
import { RequireAuth } from "@/components/generated/guards";

export default function AppLayoutRoute() {
  return (
    <RequireAuth>
      <PageMeta
        title="Ruang kerja KYZIETZY GMAIL"
        description="Ruang kerja pengguna untuk mencatat setoran akun Gmail, memantau status, dan melihat riwayat aktivitas."
        noindex
      />
      <AppShell />
    </RequireAuth>
  );
}
