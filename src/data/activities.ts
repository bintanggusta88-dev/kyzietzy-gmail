import { supabase } from "@/lib/supabase";

export type ActivityType =
  | "account"
  | "deposit"
  | "review"
  | "announcement"
  | "security";

export interface ActivityLog {
  id: string;
  user_id: string;
  actor_id: string | null;
  actor_name: string | null;
  type: ActivityType;
  title: string;
  description: string | null;
  status: string | null;
  entity_type: "deposit" | "announcement" | "account" | null;
  entity_id: string | null;
  created_at: string;
}

export interface ActivityFilters {
  userId?: string;
  type?: ActivityType | "all";
  status?: string | "all";
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

function fail(error: unknown): never {
  throw new Error(error instanceof Error ? error.message : String(error));
}

export async function listActivities(
  filters: ActivityFilters = {},
): Promise<{ items: ActivityLog[]; total: number }> {
  const page = filters.page && filters.page > 0 ? filters.page : 1;
  const pageSize = filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;
  const start = (page - 1) * pageSize;

  let query = supabase
    .from("activity_logs")
    .select("*", { count: "exact" })
    .eq("is_deleted", false);

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.search) query = query.ilike("title", `%${filters.search}%`);
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);

  query = query.order("created_at", { ascending: false }).range(start, start + pageSize - 1);

  const { data, error, count } = await query;
  if (error) fail(error);
  return { items: (data ?? []) as ActivityLog[], total: count ?? 0 };
}

export async function getActivity(id: string): Promise<ActivityLog | null> {
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .eq("id", id)
    .eq("is_deleted", false)
    .maybeSingle();
  if (error) fail(error);
  return (data as ActivityLog | null) ?? null;
}

export async function createActivity(input: {
  type: ActivityType;
  title: string;
  description?: string | null;
  status?: string | null;
  entity_type?: "deposit" | "announcement" | "account" | null;
  entity_id?: string | null;
  user_id?: string;
}): Promise<void> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  const user = authData.user;
  if (!user) throw new Error("Not authenticated");

  const meta = (user.user_metadata ?? {}) as { full_name?: string };
  const actorName = meta.full_name ?? user.email ?? null;

  const { error } = await supabase.from("activity_logs").insert({
    type: input.type,
    title: input.title,
    description: input.description ?? null,
    status: input.status ?? null,
    entity_type: input.entity_type ?? null,
    entity_id: input.entity_id ?? null,
    user_id: input.user_id ?? user.id,
    actor_id: user.id,
    actor_name: actorName,
  });
  if (error) fail(error);
}

export async function listActivitiesForExport(
  filters: Omit<ActivityFilters, "page" | "pageSize"> = {},
): Promise<ActivityLog[]> {
  const pageSize = 1000;
  const collected: ActivityLog[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const result = await listActivities({ ...filters, page, pageSize });
    collected.push(...result.items);
    if (result.items.length < pageSize || collected.length >= result.total) break;
  }
  return collected;
}
