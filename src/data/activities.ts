import { supabase } from "@/lib/supabase";

export interface ActivityItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  description: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export async function listActivities(filters: {
  userId?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<{ items: ActivityItem[]; total: number }> {
  let query = supabase
    .from("activities")
    .select("*", { count: "exact" })
    .or("is_deleted.eq.false,is_deleted.is.null")
    .order("created_at", { ascending: false });

  if (filters.userId) query = query.eq("user_id", filters.userId);
  if (typeof filters.limit === "number" && typeof filters.offset === "number") {
    query = query.range(filters.offset, filters.offset + filters.limit - 1);
  } else if (typeof filters.limit === "number") {
    query = query.limit(filters.limit);
  }

  const { data, error, count } = await query;
  if (error) return { items: [], total: 0 };
  return {
    items: (data ?? []) as ActivityItem[],
    total: count ?? 0,
  };
}

export async function createActivity(input: {
  userId?: string;
  type: string;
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
