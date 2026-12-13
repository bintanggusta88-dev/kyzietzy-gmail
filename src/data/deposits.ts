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

function fail(error: unknown): never {
  throw new Error(error instanceof Error ? error.message : String(error));
}

async function currentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error) fail(error);
  if (!data.user) throw new Error("Not authenticated");
  return data.user.id;
}

export async function listDeposits(
  filters: DepositFilters = {},
): Promise<{ items: GmailDeposit[]; total: number }> {
  let query = supabase
    .from("gmail_deposits")
    .select("*", { count: "exact" })
    .eq("is_deleted", false);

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
    .eq("is_deleted", false)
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
      account_email: input.account_email,
      generated_account_id: input.generated_account_id ?? null,
      account_name: input.account_name ?? null,
      note: input.note ?? null,
      screenshot_url: input.screenshot_url ?? null,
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
    .eq("id", id)
    .eq("is_deleted", false);
  if (error) fail(error);
}

export async function deleteDeposit(id: string): Promise<void> {
  const { error } = await supabase
    .from("gmail_deposits")
    .update({ is_deleted: true })
    .eq("id", id)
    .eq("is_deleted", false);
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
  const payload = (data ?? {}) as {
    payout?: number | string;
    balance?: number | string;
    status?: DepositStatus;
  };
  return {
    payout: Number(payload.payout ?? 0),
    balance: Number(payload.balance ?? 0),
    status: payload.status,
  };
}

async function countByStatus(
  userId: string | undefined,
  status: DepositStatus | undefined,
): Promise<number> {
  let query = supabase
    .from("gmail_deposits")
    .select("*", { count: "exact", head: true })
    .eq("is_deleted", false);
  if (userId) query = query.eq("user_id", userId);
  if (status) query = query.eq("status", status);
  const { count, error } = await query;
  if (error) fail(error);
  return count ?? 0;
}

export async function countDeposits(
  userId?: string,
): Promise<{
  total: number;
  pending: number;
  reviewing: number;
  approved: number;
  rejected: number;
}> {
  const total = await countByStatus(userId, undefined);
  const pending = await countByStatus(userId, "pending");
  const reviewing = await countByStatus(userId, "reviewing");
  const approved = await countByStatus(userId, "approved");
  const rejected = await countByStatus(userId, "rejected");
  return { total, pending, reviewing, approved, rejected };
}

export interface DepositTrendPoint {
  date: string;
  label: string;
  fullLabel: string;
  count: number;
  approved: number;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function getDepositTrend(
  userId: string,
  days = 7,
): Promise<DepositTrendPoint[]> {
  const span = days > 0 ? days : 7;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - (span - 1));

  const points: DepositTrendPoint[] = [];
  for (let index = 0; index < span; index += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    points.push({
      date: localDateKey(day),
      label: day.toLocaleDateString("id-ID", { weekday: "short" }),
      fullLabel: day.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "short",
      }),
      count: 0,
      approved: 0,
    });
  }

  const { data, error } = await supabase
    .from("gmail_deposits")
    .select("created_at,status")
    .eq("user_id", userId)
    .eq("is_deleted", false)
    .gte("created_at", start.toISOString());

  if (error) fail(error);

  const byDate = new Map(points.map((point) => [point.date, point]));
  for (const row of (data ?? []) as { created_at: string; status: DepositStatus }[]) {
    const point = byDate.get(localDateKey(new Date(row.created_at)));
    if (!point) continue;
    point.count += 1;
    if (row.status === "approved") point.approved += 1;
  }

  return points;
}
