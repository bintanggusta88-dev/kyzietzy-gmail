import { supabase } from "@/lib/supabase";

export type GeneratedStatus = "available" | "claimed" | "deposited";

export interface GeneratedAccount {
  id: string;
  user_id: string | null;
  email: string;
  status: GeneratedStatus;
  created_by: string | null;
  created_at: string;
  updated_at?: string;
  is_deleted: boolean;
}

function fail(error: unknown): never {
  if (error instanceof Error) throw error;
  if (error && typeof error === "object" && "message" in error) {
    throw new Error(String((error as { message: unknown }).message));
  }
  throw new Error(String(error));
}

export async function listGeneratedAccounts(filters: {
  userId?: string;
  status?: GeneratedStatus | "all";
  limit?: number;
} = {}): Promise<GeneratedAccount[]> {
  let query = supabase
    .from("generated_accounts")
    .select("*")
    .or("is_deleted.eq.false,is_deleted.is.null")
    .order("created_at", { ascending: false });

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status);
  if (typeof filters.limit === "number") query = query.limit(filters.limit);

  const { data, error } = await query;
  if (error) fail(error);
  return (data ?? []) as GeneratedAccount[];
}

export async function countAvailableGeneratedPool(): Promise<number> {
  const { count, error } = await supabase
    .from("generated_accounts")
    .select("id", { count: "exact", head: true })
    .eq("status", "available")
    .is("user_id", null)
    .or("is_deleted.eq.false,is_deleted.is.null");
  if (error) return 0;
  return count ?? 0;
}

export async function claimGeneratedAccount(): Promise<GeneratedAccount> {
  const { data, error } = await supabase.rpc("claim_generated_account");
  if (error) fail(error);
  return data as GeneratedAccount;
}

export async function createGeneratedAccount(input: {
  email: string;
  userId?: string;
}): Promise<GeneratedAccount> {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Format alamat Gmail tidak valid.");
  }
  const { data: authData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("generated_accounts")
    .insert({
      email: cleanEmail,
      user_id: null,
      status: "available",
      is_deleted: false,
      created_by: authData.user?.id ?? null,
    })
    .select("*")
    .single();
  if (error) fail(error);
  return data as GeneratedAccount;
}

export async function deleteGeneratedAccount(id: string): Promise<void> {
  const { error } = await supabase
    .from("generated_accounts")
    .update({ is_deleted: true })
    .eq("id", id);
  if (error) fail(error);
}
