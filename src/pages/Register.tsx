import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageMeta } from "@/components/common/PageMeta";
import { AuthLayout } from "@/components/generated/AuthLayout";
import { Button, Field, OtpInput, fieldClass } from "@/components/generated/ui";
import { updateMyProfile } from "@/data/profile";
import { supabase } from "@/lib/supabase";

export default function Register() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState<"form" | "code">("form");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async () => {
    const name = fullName.trim();
    const target = email.trim().toLowerCase();
    if (name.length < 2) {
      setError("Masukkan nama lengkap minimal 2 karakter.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (!agreed) {
      setError("Centang persetujuan penggunaan data untuk melanjutkan.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: target,
      options: { shouldCreateUser: true, data: { full_name: name } },
    });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setEmail(target);
    setStep("code");
    setResendIn(60);
  };

  const verify = async () => {
    if (code.trim().length !== 6) {
      setError("Masukkan 6 digit kode dari email.");
      return;
    }
    setLoading(true);
    setError(null);
    const cleanToken = code.trim();
    let { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: cleanToken,
      type: "email",
    });
    if (verifyError) {
      const signupRes = await supabase.auth.verifyOtp({
        email,
        token: cleanToken,
        type: "signup",
      });
      verifyError = signupRes.error;
    }
    if (verifyError) {
      setLoading(false);
      setError("Kode tidak valid atau sudah kedaluwarsa.");
      return;
    }
    try {
      await updateMyProfile({ full_name: fullName.trim() });
    } catch {
      // profile completion is retried by the workspace loader
    }
    setLoading(false);
    navigate("/dashboard", { replace: true });
  };
  return (
    <AuthLayout
      title={step === "form" ? "Buat akun baru" : "Verifikasi email"}
      description={
        step === "form"
          ? "Daftar dengan email aktif. Setiap akun mendapat ruang data sendiri untuk setoran dan riwayat."
          : `Kami mengirim kode 6 digit ke ${email}. Masukkan kode untuk menyelesaikan pendaftaran.`
      }
      footer={
        step === "form" ? (
          <p>
            Sudah punya akun?{" "}
            <Link to="/login" className="font-medium text-brand hover:text-brand-soft">
              Masuk
            </Link>
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setCode("");
              setError(null);
            }}
            className="text-sm text-white/55 transition hover:text-white"
          >
            Ubah data pendaftaran
          </button>
        )
      }
    >
      <PageMeta
        title="Daftar Akun KYZIETZY GMAIL"
        description="Buat akun baru untuk menyetor akun Gmail, memantau status, dan menarik saldo di KYZIETZY GMAIL."
      />

      {step === "form" ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void sendCode();
          }}
        >
          <Field label="Nama lengkap" htmlFor="register-name">
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Nama Anda"
              aria-label="Nama lengkap"
              className={fieldClass}
            />
          </Field>

          <Field label="Email" htmlFor="register-email">
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@gmail.com"
              aria-label="Email pendaftaran"
              className={fieldClass}
            />
          </Field>

          <label className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-xs leading-relaxed text-white/60">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              aria-label="Setujui penyimpanan data akun"
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-transparent accent-[#FF1010]"
            />
            <span>
              Saya menyetujui penyimpanan email, nama, dan data setoran akun Gmail pada platform KYZIETZY GMAIL untuk keperluan peninjauan dan penarikan saldo.
            </span>
          </label>

          {error ? (
            <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
              {error}
            </p>
          ) : null}

          <Button type="submit" loading={loading} className="w-full">
            Kirim kode verifikasi
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-medium text-white/75">Kode verifikasi</label>
            <OtpInput value={code} onChange={setCode} disabled={loading} autoFocus />
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs text-brand-soft">
              {error}
            </p>
          ) : null}

          <Button type="button" loading={loading} onClick={() => void verify()} className="w-full">
            Verifikasi dan buat akun
          </Button>

          <div className="text-center">
            <button
              type="button"
              disabled={resendIn > 0 || loading}
              onClick={() => void sendCode()}
              className="text-xs text-white/50 transition hover:text-brand disabled:opacity-40"
            >
              {resendIn > 0 ? `Kirim ulang dalam ${resendIn} detik` : "Kirim ulang kode"}
            </button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
