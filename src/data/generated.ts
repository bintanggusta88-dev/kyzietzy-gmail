import { supabase } from "@/lib/supabase";

export type GeneratedStatus = "available" | "deposited";

export interface GeneratedAccount {
  id: string;
  user_id: string;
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

export function generateGmailAddress(prefix = "kyzie"): string {
  const letters = Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 4);
  const digits = String(Math.floor(100 + Math.random() * 900));
  return `${prefix}${letters}${digits}@gmail.com`.toLowerCase();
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

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (typeof filters.limit === "number") {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) fail(error);
  return (data ?? []) as GeneratedAccount[];
}

export async function createGeneratedAccount(input: {
  email: string;
  userId: string;
}): Promise<GeneratedAccount> {
  const { data: authData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("generated_accounts")
    .insert({
      email: input.email.trim().toLowerCase(),
      user_id: input.userId || authData.user?.id || "",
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
