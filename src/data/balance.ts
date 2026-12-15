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
  throw new Error(error instanceof Error ? error.message : String(error));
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
