import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Gift, Mail, RotateCcw, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PageMeta } from "@/components/common/PageMeta";
import { AuthLayout } from "@/components/generated/AuthLayout";
import { Button, Field, fieldClass } from "@/components/generated/ui";
import { supabase } from "@/lib/supabase";
import { updateMyProfile } from "@/data/profile";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [referralCode, setReferralCode] = useState(
    (searchParams.get("ref") ?? "").trim().toUpperCase(),
  );
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"form" | "code">("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setInterval(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const submitForm = async () => {
    const name = fullName.trim();
    const target = email.trim().toLowerCase();
    if (!(name.length >= 2)) {
      setError("Masukkan nama tampilan minimal 2 karakter.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError("Format email belum benar.");
      return;
    }
    if (!consent) {
      setError("Centang persetujuan penggunaan data untuk melanjutkan.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: target,
      options: {
        shouldCreateUser: true,
        data: {
          full_name: name,
          referred_by_code: referralCode.trim().toUpperCase() || null,
        },
      },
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
    let verified = false;
    for (const otpType of ["signup", "email", "magiclink"] as const) {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code.trim(),
        type: otpType,
      });
      if (!verifyError) {
        verified = true;
        break;
      }
    }
    if (!verified) {
      setLoading(false);
      setError("Kode tidak valid atau sudah kedaluwarsa.");
      return;
    }
    try {
      await updateMyProfile({ full_name: fullName.trim() });
    } catch {
      // profil disinkronkan saat login
    }
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user?.id) {
      await supabase
        .rpc("handle_referral_registration", {
          _new_user_id: userData.user.id,
          _ref_code: referralCode.trim().toUpperCase(),
        })
        .catch(() => undefined);
    }
    await supabase.auth.signOut().catch(() => undefined);
    setLoading(false);
    toast.success("Success Create Your Account You Can Back To Menu Login");
    navigate("/login", {
      replace: true,
      state: { email },
    });
  };

  const resend = async () => {
    if (resendIn > 0) return;
    setLoading(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        data: {
          full_name: fullName.trim(),
          referred_by_code: referralCode.trim().toUpperCase() || null,
        },
      },
    });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setResendIn(60);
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
        title="Registrasi, KYZIETZY GMAIL"
        description="Buat akun KYZIETZY GMAIL dengan verifikasi email untuk mencatat setoran akun Gmail dan memantau statusnya."
      />

      {step === "form" ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submitForm();
          }}
        >
          <Field label="Nama tampilan" htmlFor="register-name">
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
                aria-hidden="true"
              />
              <input
                id="register-name"
                type="text"
                aria-label="Nama tampilan"
                autoComplete="name"
                placeholder="Nama Anda"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className={`${fieldClass} pl-10`}
              />
            </div>
          </Field>
          <Field label="Email" htmlFor="register-email">
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
                aria-hidden="true"
              />
              <input
                id="register-email"
                type="email"
                aria-label="Email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={`${fieldClass} pl-10`}
              />
            </div>
          </Field>
          <Field label="Kode Referral (Opsional)" htmlFor="register-ref">
            <div className="relative">
              <Gift
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
                aria-hidden="true"
              />
              <input
                id="register-ref"
                type="text"
                aria-label="Kode Referral"
                placeholder="Contoh: KYZ123ABC"
                value={referralCode}
                onChange={(event) => setReferralCode(event.target.value.toUpperCase())}
                className={`${fieldClass} pl-10 uppercase`}
              />
            </div>
          </Field>
          <label className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-3 text-xs text-white/60">
            <input
              type="checkbox"
              aria-label="Persetujuan penggunaan data"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-transparent accent-[#FF1010]"
            />
            <span>
              Saya setuju data akun dan aktivitas disimpan untuk keperluan peninjauan setoran.
            </span>
          </label>
          {error ? (
            <p role="alert" className="rounded-xl border border-brand/30 bg-brand/10 px-3.5 py-2.5 text-xs text-brand-soft">
              {error}
            </p>
          ) : null}
          <Button type="submit" loading={loading} className="w-full">
            Daftar dengan email
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-white/40">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/70" aria-hidden="true" />
            Tidak ada kata sandi yang disimpan. Akses memakai kode sekali pakai ke email.
          </p>
        </form>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void verify();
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
          <Button type="submit" loading={loading} className="w-full">
            Verifikasi dan selesai
          </Button>
          <button
            type="button"
            disabled={resendIn > 0 || loading}
            onClick={() => void resend()}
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
