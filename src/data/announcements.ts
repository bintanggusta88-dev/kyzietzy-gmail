import { supabase } from "@/lib/supabase";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  published: boolean;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

function fail(error: unknown): never {
  throw new Error(error instanceof Error ? error.message : String(error));
}

export async function listAnnouncements(options: {
  publishedOnly?: boolean;
  limit?: number;
} = {}): Promise<Announcement[]> {
  let query = supabase
    .from("announcements")
    .select("*")
    .eq("is_deleted", false);

  if (options.publishedOnly) query = query.eq("published", true);

  query = query.order("created_at", { ascending: false });

  if (typeof options.limit === "number") query = query.limit(options.limit);

  const { data, error } = await query;
  if (error) fail(error);
  return (data ?? []) as Announcement[];
}

export async function createAnnouncement(input: {
  title: string;
  body: string;
  published: boolean;
}): Promise<Announcement> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  if (!authData.user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      title: input.title,
      body: input.body,
      published: input.published,
      author_id: authData.user.id,
    })
    .select("*")
    .single();
  if (error) fail(error);
  return data as Announcement;
}

export async function updateAnnouncement(
  id: string,
  patch: { title?: string; body?: string; published?: boolean },
): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update(patch)
    .eq("id", id)
    .eq("is_deleted", false);
  if (error) fail(error);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update({ is_deleted: true })
    .eq("id", id)
    .eq("is_deleted", false);
  if (error) fail(error);
}
