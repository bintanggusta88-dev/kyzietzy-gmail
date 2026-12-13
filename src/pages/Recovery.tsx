import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, LifeBuoy, Mail } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { AuthLayout } from "@/components/generated/AuthLayout";
import { Button, Field, fieldClass } from "@/components/generated/ui";
import { supabase } from "@/lib/supabase";

export default function Recovery() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const target = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError("Masukkan email terdaftar dengan format yang benar.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: target,
      options: { shouldCreateUser: false },
    });
    setLoading(false);
    if (otpError) {
      const message = otpError.message.toLowerCase();
      setError(
        message.includes("not allowed") || message.includes("signup")
          ? "Email ini belum terdaftar. Buat akun baru terlebih dahulu."
          : otpError.message,
      );
      return;
    }
    navigate("/login", { replace: true, state: { email: target, recovery: true } });
  };

  return (
    <AuthLayout
      title="Pemulihan akses"
      description="Akun KYZIETZY GMAIL tidak memakai kata sandi. Untuk memulihkan akses, kami mengirim kode masuk baru ke email terdaftar."
      footer={
        <p>
          Ingat email Anda?{" "}
          <Link to="/login" className="font-medium text-brand hover:text-brand-soft">
            Kembali ke halaman masuk
          </Link>
        </p>
      }
    >
      <PageMeta
        title="Pemulihan Akses, KYZIETZY GMAIL"
        description="Pulihkan akses akun KYZIETZY GMAIL dengan mengirim kode masuk baru ke email terdaftar."
      />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="flex gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-3 text-xs leading-relaxed text-white/60">
          <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          Kode masuk lama tidak diperlukan. Cukup akses email terdaftar untuk menerima kode baru.
        </div>
        <Field label="Email terdaftar" htmlFor="recovery-email">
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
              aria-hidden="true"
            />
            <input
              id="recovery-email"
              type="email"
              aria-label="Email terdaftar"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={`${fieldClass} pl-10`}
            />
          </div>
        </Field>
        {error ? (
          <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3.5 py-2.5 text-xs text-brand-soft">
            {error}
          </p>
        ) : null}
        <Button type="submit" loading={loading} className="w-full">
          Kirim kode masuk
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
    </AuthLayout>
  );
}
