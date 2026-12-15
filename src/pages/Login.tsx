import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, KeyRound, Mail, RotateCcw } from "lucide-react";
import { PageMeta } from "@/components/common/PageMeta";
import { AuthLayout } from "@/components/generated/AuthLayout";
import { Button, Field, fieldClass } from "@/components/generated/ui";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/generated/AuthProvider";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

interface LoginState {
  email?: string;
  recovery?: boolean;
  from?: string;
}

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, profile } = useAuth();
  const initial = (location.state ?? {}) as LoginState;
  const [email, setEmail] = useState(initial.email ?? "");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    initial.recovery ? "Kode masuk sudah dikirim ke email Anda." : null,
  );
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (!session) return;
    const fallback = profile?.role === "admin" ? "/admin/setoran" : "/dashboard";
    const target = initial.from && initial.from.startsWith("/") ? initial.from : fallback;
    navigate(target, { replace: true });
  }, [session, profile?.role, initial.from, navigate]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setInterval(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const sendCode = async () => {
    if (loading) return;
    const target = email.trim().toLowerCase();
    if (!target) {
      setError("Masukkan alamat email Anda.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError("Format email belum benar.");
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
          ? "Email ini belum terdaftar. Silakan buat akun terlebih dahulu."
          : otpError.message,
      );
      return;
    }
    setEmail(target);
    setStep("code");
    setResendIn(60);
    setNotice("Kode 6 digit sudah dikirim ke email Anda.");
  };

  const verifyCode = async () => {
    if (loading) return;
    const token = code.trim();
    if (token.length !== 6) {
      setError("Masukkan 6 digit kode dari email.");
      return;
    }
    setLoading(true);
    setError(null);

    let verified = false;
    for (const otpType of ["email", "magiclink", "signup"] as const) {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token,
        type: otpType,
      });
      if (!verifyError) {
        verified = true;
        break;
      }
    }

    if (!verified) {
      setLoading(false);
      setError("Kode tidak valid atau sudah kedaluwarsa. Minta kode baru.");
      return;
    }

    navigate("/dashboard", { replace: true });
  };
  return (
    <AuthLayout
      title={step === "email" ? "Welcome To Gmail KyzieTzy" : "Masukkan kode akses"}
      description={
        step === "email"
          ? "Masuk dengan kode sekali pakai yang kami kirim ke email Anda. Kode berlaku sementara dan tidak perlu kata sandi."
          : "Kode berlaku sementara. Periksa kotak masuk dan folder spam bila belum terlihat."
      }
      footer={
        step === "email" ? (
          <p>
            Belum punya akun?{" "}
            <Link to="/registrasi" className="font-medium text-brand hover:text-brand-soft">
              Buat akun
            </Link>
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setCode("");
              setError(null);
              setNotice(null);
            }}
            className="text-sm text-white/55 transition hover:text-white"
          >
            Gunakan email lain
          </button>
        )
      }
    >
      <PageMeta
        title="Masuk, KYZIETZY GMAIL"
        description="Masuk ke ruang kerja KYZIETZY GMAIL dengan kode sekali pakai yang dikirim ke email terdaftar."
      />

      {notice ? (
        <div className="mb-4 rounded-xl border border-brand/25 bg-brand/10 px-3.5 py-2.5 text-xs text-brand-soft">
          {notice}
        </div>
      ) : null}

      {step === "email" ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void sendCode();
          }}
        >
          <Field label="Email terdaftar" htmlFor="login-email">
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
                aria-hidden="true"
              />
              <input
                id="login-email"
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
          <Button type="submit" loading={loading} disabled={loading} className="w-full">
            Kirim kode masuk
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-white/40">
            <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/70" aria-hidden="true" />
            Akun baru wajib dibuat terlebih dahulu melalui halaman Buat akun.
          </p>
        </form>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void verifyCode();
          }}
        >
          <div className="space-y-2">
            <span className="text-xs font-medium text-white/70">Kode verifikasi</span>
            <InputOTP
              maxLength={6}
              value={code}
              onChange={setCode}
              containerClassName="justify-between"
            >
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
          </div>
          {error ? (
            <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3.5 py-2.5 text-xs text-brand-soft">
              {error}
            </p>
          ) : null}
          <Button type="submit" loading={loading} disabled={loading} className="w-full">
            Verifikasi dan masuk
          </Button>
          <button
            type="button"
            disabled={resendIn > 0 || loading}
            onClick={() => void sendCode()}
            className="flex w-full items-center justify-center gap-1.5 text-xs text-white/50 transition hover:text-white disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {resendIn > 0 ? `Kirim ulang dalam ${resendIn} detik` : "Kirim ulang kode"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
