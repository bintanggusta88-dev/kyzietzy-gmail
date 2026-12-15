import { supabase } from "@/lib/supabase";

export type DepositStatus = "pending" | "reviewing" | "approved" | "rejected";

export interface GmailDeposit {
  id: string;
  user_id: string;
  account_email: string;
  account_name: string | null;
  note: string | null;
  screenshot_url: string | null;
  generated_account_id: string | null;
  status: DepositStatus;
  payout_amount: number;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DepositFilters {
  userId?: string;
  status?: DepositStatus | "all";
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export interface DepositTrendPoint {
  date: string;
  label: string;
  total: number;
  approved: number;
}

function fail(error: unknown): never {
  if (error instanceof Error) throw error;
  if (error && typeof error === "object" && "message" in error) {
    throw new Error(String((error as { message: unknown }).message));
  }
  throw new Error(String(error));
}

async function currentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error) fail(error);
  if (!data.user) throw new Error("Sesi login tidak ditemukan.");
  return data.user.id;
}

export async function listDeposits(
  filters: DepositFilters = {},
): Promise<{ items: GmailDeposit[]; total: number }> {
  let query = supabase
    .from("gmail_deposits")
    .select("*", { count: "exact" })
    .or("is_deleted.eq.false,is_deleted.is.null");

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.search) {
    query = query.ilike("account_email", `%${filters.search}%`);
  }
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);

  query = query.order("created_at", { ascending: false });

  if (typeof filters.limit === "number" && typeof filters.offset === "number") {
    query = query.range(filters.offset, filters.offset + filters.limit - 1);
  } else if (typeof filters.limit === "number") {
    query = query.limit(filters.limit);
  }

  const { data, error, count } = await query;
  if (error) fail(error);
  return {
    items: ((data ?? []) as GmailDeposit[]).map((row) => ({
      ...row,
      payout_amount: Number(row.payout_amount ?? 0),
    })),
    total: count ?? 0,
  };
}

export async function getDeposit(id: string): Promise<GmailDeposit | null> {
  const { data, error } = await supabase
    .from("gmail_deposits")
    .select("*")
    .eq("id", id)
    .or("is_deleted.eq.false,is_deleted.is.null")
    .maybeSingle();
  if (error) fail(error);
  if (!data) return null;
  return {
    ...(data as GmailDeposit),
    payout_amount: Number((data as { payout_amount?: number }).payout_amount ?? 0),
  };
}

export async function createDeposit(input: {
  account_email: string;
  generated_account_id?: string | null;
  account_name?: string | null;
  note?: string | null;
  screenshot_url?: string | null;
}): Promise<GmailDeposit> {
  const userId = await currentUserId();
  const { data, error } = await supabase
    .from("gmail_deposits")
    .insert({
      user_id: userId,
      account_email: input.account_email.trim().toLowerCase(),
      generated_account_id: input.generated_account_id ?? null,
      account_name: input.account_name ?? null,
      note: input.note ?? null,
      screenshot_url: input.screenshot_url ?? null,
      status: "pending",
      is_deleted: false,
    })
    .select("*")
    .single();
  if (error) fail(error);
  return data as GmailDeposit;
}

export async function updateDeposit(
  id: string,
  patch: {
    account_email?: string;
    account_name?: string | null;
    note?: string | null;
    screenshot_url?: string | null;
  },
): Promise<void> {
  const { error } = await supabase
    .from("gmail_deposits")
    .update(patch)
    .eq("id", id);
  if (error) fail(error);
}

export async function deleteDeposit(id: string): Promise<void> {
  const { error } = await supabase
    .from("gmail_deposits")
    .update({ is_deleted: true })
    .eq("id", id);
  if (error) fail(error);
}

export async function reviewDeposit(
  id: string,
  status: "reviewing" | "approved" | "rejected",
  adminNote: string,
): Promise<{ payout: number; balance: number; status?: DepositStatus }> {
  const { data, error } = await supabase.rpc("review_deposit", {
    _deposit: id,
    _status: status,
    _note: adminNote,
  });
  if (error) fail(error);
  const result = (data ?? {}) as { payout?: number; balance?: number; status?: DepositStatus };
  return {
    payout: Number(result.payout ?? 0),
    balance: Number(result.balance ?? 0),
    status: result.status,
  };
}

export async function countDeposits(userId?: string): Promise<{
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}> {
  let query = supabase
    .from("gmail_deposits")
    .select("status")
    .or("is_deleted.eq.false,is_deleted.is.null");
  if (userId) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) fail(error);
  const rows = (data ?? []) as { status: string }[];
  return {
    total: rows.length,
    pending: rows.filter((r) => r.status === "pending" || r.status === "reviewing").length,
    approved: rows.filter((r) => r.status === "approved").length,
    rejected: rows.filter((r) => r.status === "rejected").length,
  };
}

export async function getDepositTrend(
  userId?: string,
  days = 7,
): Promise<DepositTrendPoint[]> {
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  let query = supabase
    .from("gmail_deposits")
    .select("created_at, status")
    .or("is_deleted.eq.false,is_deleted.is.null")
    .gte("created_at", start.toISOString());

  if (userId) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) fail(error);

  const rows = (data ?? []) as { created_at: string; status: string }[];
  const points: DepositTrendPoint[] = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
    const matched = rows.filter((r) => (r.created_at ?? "").slice(0, 10) === key);
    points.push({
      date: key,
      label,
      total: matched.length,
      approved: matched.filter((r) => r.status === "approved").length,
    });
  }

  return points;
}
