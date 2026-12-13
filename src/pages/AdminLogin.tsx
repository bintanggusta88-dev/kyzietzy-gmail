import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, Mail, ShieldHalf } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { useAuth } from "@/components/generated/AuthProvider";
import { Brand } from "@/components/generated/Brand";
import { Button, Card, Field, fieldClass } from "@/components/generated/ui";
import { supabase } from "@/lib/supabase";
import { getMyProfile } from "@/data/profile";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { profile, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && profile?.role === "admin") navigate("/admin", { replace: true });
  }, [authLoading, profile, navigate]);

  const describeAuthError = (message: string): string => {
    const lower = message.toLowerCase();
    if (lower.includes("rate limit") || lower.includes("too many")) {
      return "Terlalu banyak permintaan kode. Tunggu beberapa menit lalu coba lagi.";
    }
    if (lower.includes("signups not allowed") || lower.includes("user not found")) {
      return "Email ini belum terdaftar. Daftar dulu sebagai pengguna, lalu minta peran admin.";
    }
    if (lower.includes("expired") || lower.includes("invalid") || lower.includes("token")) {
      return "Kode tidak valid atau sudah kedaluwarsa.";
    }
    return message;
  };

  const sendCode = async () => {
    const target = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError("Masukkan email admin dengan format yang benar.");
      return;
    }
    setLoading(true);
    setError(null);
    const { data: isAdmin, error: checkError } = await supabase.rpc("is_admin_email", {
      _email: target,
    });
    if (checkError) {
      setLoading(false);
      setError("Pemeriksaan hak admin gagal. Periksa koneksi lalu coba lagi.");
      return;
    }
    if (isAdmin !== true) {
      setLoading(false);
      setError("Email ini tidak terdaftar sebagai admin. Gunakan email pemilik aplikasi.");
      return;
    }
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: target,
      options: { shouldCreateUser: false },
    });
    setLoading(false);
    if (otpError) {
      setError(describeAuthError(otpError.message));
      return;
    }
    setEmail(target);
    setStep("code");
  };

  const verify = async () => {
    if (code.trim().length !== 6) {
      setError("Masukkan 6 digit kode dari email.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code.trim(),
      type: "email",
    });
    if (verifyError) {
      setLoading(false);
      setError(describeAuthError(verifyError.message));
      return;
    }
    const next = await getMyProfile();
    setLoading(false);
    if (next.role === "admin") {
      navigate("/admin", { replace: true });
    } else {
      navigate("/admin/forbidden", { replace: true });
    }
  };

  return (
    <div className="kx-shell flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10">
      <PageMeta
        title="Masuk Admin, KYZIETZY GMAIL"
        description="Pintu masuk operator KYZIETZY GMAIL untuk meninjau setoran, mengelola pengguna, dan menerbitkan pengumuman."
      />
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Brand to="/" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/35 bg-brand/10 px-3 py-1 text-[11px] text-brand-soft">
            <ShieldHalf className="h-3.5 w-3.5" aria-hidden="true" />
            Panel Admin
          </span>
        </div>
        <Card className="space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-white">Masuk sebagai operator</h1>
            <p className="mt-1 text-sm text-white/55">
              Gunakan email yang memiliki hak akses admin. Peran tidak dapat dipilih di halaman ini.
            </p>
          </div>

          {step === "email" ? (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void sendCode();
              }}
            >
              <Field label="Email admin" htmlFor="admin-email">
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    aria-label="Email admin"
                    autoComplete="email"
                    placeholder="admin@email.com"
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
                Kirim kode admin
              </Button>
            </form>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void verify();
              }}
            >
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-white/60">
                <KeyRound className="h-4 w-4 text-brand" aria-hidden="true" />
                <span className="truncate">{email}</span>
              </div>
              <InputOTP maxLength={6} value={code} onChange={setCode} containerClassName="justify-between">
                <InputOTPGroup className="flex w-full justify-between gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="h-12 w-full rounded-xl border border-white/12 bg-white/[0.04] text-base text-white first:rounded-xl last:rounded-xl"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {error ? (
                <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3.5 py-2.5 text-xs text-brand-soft">
                  {error}
                </p>
              ) : null}
              <Button type="submit" loading={loading} className="w-full">
                Masuk ke panel admin
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  setError(null);
                }}
                className="w-full text-xs text-white/50 hover:text-white"
              >
                Gunakan email lain
              </button>
            </form>
          )}
        </Card>
        <p className="mt-6 text-center text-xs text-white/35">
          Bukan operator?{" "}
          <Link to="/login" className="text-white/55 underline-offset-4 hover:text-brand">
            Masuk sebagai pengguna
          </Link>
        </p>
      </div>
    </div>
  );
}
