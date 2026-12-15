import { supabase } from "@/lib/supabase";

export type WithdrawalStatus = "pending" | "processing" | "paid" | "rejected";

export interface PlatformSettings {
  rate_per_account: number;
  min_withdrawal: number;
  withdrawal_open: boolean;
  deposit_open: boolean;
  deposit_closed_message: string;
}

export interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  bank_name: string;
  account_number: string;
  account_holder: string;
  status: WithdrawalStatus;
  admin_note: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_CLOSED_MESSAGE =
  "Sementara Setoran Ditutup Karena Target Dari Client Sudah Tercapai.\nTerimakasih.\nSalam Hangat Dari @KyzieTzy";

function fail(error: unknown): never {
  if (error instanceof Error) throw error;
  if (error && typeof error === "object" && "message" in error) {
    throw new Error(String((error as { message: unknown }).message));
  }
  throw new Error(String(error));
}

function toNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const { data, error } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) fail(error);
  const row = (data ?? {}) as Record<string, unknown>;
  return {
    rate_per_account: toNumber(row.rate_per_account ?? 5200),
    min_withdrawal: toNumber(row.min_withdrawal ?? 1200),
    withdrawal_open: row.withdrawal_open !== false,
    deposit_open: row.deposit_open !== false,
    deposit_closed_message:
      typeof row.deposit_closed_message === "string" && row.deposit_closed_message.trim()
        ? row.deposit_closed_message
        : DEFAULT_CLOSED_MESSAGE,
  };
}

export async function updatePlatformSettings(
  ratePerAccount: number,
  minWithdrawal: number,
  extra?: {
    withdrawal_open?: boolean;
    deposit_open?: boolean;
    deposit_closed_message?: string;
  },
): Promise<void> {
  if (!Number.isFinite(ratePerAccount) || ratePerAccount < 0) {
    throw new Error("Tarif per akun tidak valid");
  }
  if (!Number.isFinite(minWithdrawal) || minWithdrawal < 0) {
    throw new Error("Batas minimal penarikan tidak valid");
  }
  const payload: Record<string, unknown> = {
    rate_per_account: ratePerAccount,
    min_withdrawal: minWithdrawal,
  };
  if (extra?.withdrawal_open !== undefined) payload.withdrawal_open = extra.withdrawal_open;
  if (extra?.deposit_open !== undefined) payload.deposit_open = extra.deposit_open;
  if (extra?.deposit_closed_message !== undefined) {
    payload.deposit_closed_message = extra.deposit_closed_message;
  }

  const { error } = await supabase
    .from("platform_settings")
    .update(payload)
    .eq("id", 1);
  if (error) fail(error);
}

export async function listMyWithdrawals(userId?: string): Promise<Withdrawal[]> {
  let targetId = userId;
  if (!targetId) {
    const { data: authData } = await supabase.auth.getUser();
    targetId = authData.user?.id;
  }
  if (!targetId) return [];

  const { data, error } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("user_id", targetId)
    .or("is_deleted.eq.false,is_deleted.is.null")
    .order("created_at", { ascending: false });
  if (error) fail(error);
  return ((data ?? []) as Withdrawal[]).map((row) => ({
    ...row,
    amount: toNumber(row.amount),
  }));
}

export async function requestWithdrawal(input: {
  amount: number;
  bank_name: string;
  account_number: string;
  account_holder: string;
}): Promise<Withdrawal> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  if (!authData.user) throw new Error("Sesi login tidak ditemukan.");

  const settings = await getPlatformSettings();
  if (!settings.withdrawal_open) {
    throw new Error("Penarikan saldo sedang ditutup sementara oleh admin.");
  }
  if (input.amount < settings.min_withdrawal) {
    throw new Error(`Minimal penarikan adalah Rp ${settings.min_withdrawal.toLocaleString("id-ID")}.`);
  }

  const { data: settingsRow } = await supabase
    .from("user_settings")
    .select("balance")
    .eq("user_id", authData.user.id)
    .maybeSingle();

  const currentBalance = toNumber((settingsRow as { balance?: number } | null)?.balance ?? 0);
  if (input.amount > currentBalance) {
    throw new Error("Saldo aktif tidak mencukupi untuk penarikan ini.");
  }

  const nextBalance = currentBalance - input.amount;

  const { data, error } = await supabase
    .from("withdrawals")
    .insert({
      user_id: authData.user.id,
      amount: input.amount,
      bank_name: input.bank_name.trim(),
      account_number: input.account_number.trim(),
      account_holder: input.account_holder.trim(),
      status: "pending",
      is_deleted: false,
    })
    .select("*")
    .single();
  if (error) fail(error);

  await supabase
    .from("user_settings")
    .update({ balance: nextBalance })
    .eq("user_id", authData.user.id);

  await supabase
    .from("profiles")
    .update({ balance: nextBalance })
    .eq("id", authData.user.id);

  return {
    ...(data as Withdrawal),
    amount: toNumber((data as { amount?: number }).amount),
  };
}
