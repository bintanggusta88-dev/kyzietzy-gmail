import { supabase } from "@/lib/supabase";

export type ActivityType = string;

export interface ActivityLog {
  id: string;
  user_id: string;
  type: ActivityType;
  title: string;
  description: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export type ActivityItem = ActivityLog;

export async function listActivities(filters: {
  userId?: string;
  type?: ActivityType | "all";
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<{ items: ActivityLog[]; total: number }> {
  let query = supabase
    .from("activities")
    .select("*", { count: "exact" })
    .or("is_deleted.eq.false,is_deleted.is.null")
    .order("created_at", { ascending: false });

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.search) {
    query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
  }
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);

  if (typeof filters.limit === "number" && typeof filters.offset === "number") {
    query = query.range(filters.offset, filters.offset + filters.limit - 1);
  } else if (typeof filters.limit === "number") {
    query = query.limit(filters.limit);
  }

  const { data, error, count } = await query;
  if (error) return { items: [], total: 0 };
  return {
    items: (data ?? []) as ActivityLog[],
    total: count ?? 0,
  };
}

export async function listActivitiesForExport(filters: {
  userId?: string;
  type?: ActivityType | "all";
  search?: string;
  from?: string;
  to?: string;
} = {}): Promise<ActivityLog[]> {
  const { items } = await listActivities({ ...filters, limit: 1000, offset: 0 });
  return items;
}

export async function getActivity(id: string): Promise<ActivityLog | null> {
  const { data, error } = await supabase
    .from("activities")
    .select("*")
    .eq("id", id)
    .or("is_deleted.eq.false,is_deleted.is.null")
    .maybeSingle();
  if (error || !data) return null;
  return data as ActivityLog;
}

export async function createActivity(input: {
  userId?: string;
  type: ActivityType;
  title: string;
  description?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { data: authData } = await supabase.auth.getUser();
    const targetUserId = input.userId || authData.user?.id;
    if (!targetUserId) return;

    await supabase.from("activities").insert({
      user_id: targetUserId,
      type: input.type,
      title: input.title,
      description: input.description ?? null,
      metadata: input.metadata ?? {},
      is_deleted: false,
    });
  } catch {
    // Abaikan kegagalan log aktivitas agar tidak memunculkan error [object Object]
  }
}
