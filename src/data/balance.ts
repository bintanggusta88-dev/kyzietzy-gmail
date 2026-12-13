import { supabase } from "@/lib/supabase";

export type WithdrawalStatus = "pending" | "processing" | "paid" | "rejected";

export interface PlatformSettings {
  rate_per_account: number;
  min_withdrawal: number;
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
    .select("rate_per_account, min_withdrawal")
    .eq("id", 1)
    .eq("is_deleted", false)
    .maybeSingle();
  if (error) fail(error);
  return {
    rate_per_account: toNumber(data?.rate_per_account ?? 5700),
    min_withdrawal: toNumber(data?.min_withdrawal ?? 1200),
  };
}

export async function updatePlatformSettings(
  ratePerAccount: number,
  minWithdrawal: number,
): Promise<void> {
  if (!Number.isFinite(ratePerAccount) || ratePerAccount < 0) {
    throw new Error("Tarif per akun tidak valid");
  }
  if (!Number.isFinite(minWithdrawal) || minWithdrawal < 0) {
    throw new Error("Batas minimal penarikan tidak valid");
  }
  const { error } = await supabase
    .from("platform_settings")
    .update({
      rate_per_account: ratePerAccount,
      min_withdrawal: minWithdrawal,
    })
    .eq("id", 1)
    .eq("is_deleted", false);
  if (error) fail(error);
}

export async function getMyBalance(): Promise<number> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  if (!authData.user) throw new Error("Not authenticated");
  const { data, error } = await supabase
    .from("user_settings")
    .select("balance")
    .eq("user_id", authData.user.id)
    .eq("is_deleted", false)
    .maybeSingle();
  if (error) fail(error);
  return toNumber(data?.balance ?? 0);
}

export async function listMyWithdrawals(limit = 50): Promise<Withdrawal[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  if (!authData.user) throw new Error("Not authenticated");
  const { data, error } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("user_id", authData.user.id)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
    .limit(limit);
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
}): Promise<string> {
  const { data, error } = await supabase.rpc("request_withdrawal", {
    _amount: input.amount,
    _bank_name: input.bank_name,
    _account_number: input.account_number,
    _account_holder: input.account_holder,
  });
  if (error) fail(error);
  return String(data);
}

export async function listWithdrawals(options: {
  status?: WithdrawalStatus | "all";
  limit?: number;
  offset?: number;
} = {}): Promise<{ items: Withdrawal[]; total: number }> {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;
  let query = supabase
    .from("withdrawals")
    .select("*", { count: "exact" })
    .eq("is_deleted", false);
  if (options.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }
  query = query
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  const { data, error, count } = await query;
  if (error) fail(error);
  return {
    items: ((data ?? []) as Withdrawal[]).map((row) => ({
      ...row,
      amount: toNumber(row.amount),
    })),
    total: count ?? 0,
  };
}

export async function processWithdrawal(
  id: string,
  status: "paid" | "rejected",
  note: string,
): Promise<void> {
  const { error } = await supabase.rpc("process_withdrawal", {
    _id: id,
    _status: status,
    _note: note,
  });
  if (error) fail(error);
}
