import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { Brand } from "@/components/generated/Brand";
import { Button, Card } from "@/components/generated/ui";

export default function NotFound() {
  return (
    <div className="kx-shell flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <PageMeta
        title="Halaman Tidak Ditemukan, KYZIETZY GMAIL"
        description="Alamat yang Anda buka tidak tersedia pada KYZIETZY GMAIL."
        noindex
      />
      <div className="w-full max-w-md space-y-6">
        <Brand to="/" />
        <Card className="space-y-4">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand/35 bg-brand/10 text-brand">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-white">Halaman tidak ditemukan</h1>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              Alamat ini tidak tersedia atau sudah dipindahkan. Gunakan navigasi di bawah untuk
              kembali ke ruang kerja.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/dashboard">
              <Button>Ke dashboard</Button>
            </Link>
            <Link to="/riwayat">
              <Button variant="outline">Lihat riwayat</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
