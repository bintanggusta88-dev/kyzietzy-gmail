import { supabase } from "@/lib/supabase";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  published?: boolean;
  created_by: string | null;
  created_at: string;
}

export async function listAnnouncements(): Promise<Announcement[]> {
  const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .or("is_deleted.eq.false,is_deleted.is.null")
    .gte("created_at", cutoff24h)
    .order("created_at", { ascending: false });

  if (error) return [];
  return (data ?? []) as Announcement[];
}

export async function createAnnouncement(input: {
  title: string;
  body: string;
  published?: boolean;
}): Promise<Announcement> {
  const { data: authData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("announcements")
    .insert({
      title: input.title.trim() || "Pengumuman Harian",
      body: input.body.trim(),
      created_by: authData.user?.id ?? null,
      is_deleted: false,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function updateAnnouncement(
  id: string,
  input: Partial<{ title: string; body: string; published: boolean }>,
): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update(input)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update({ is_deleted: true })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
export async function createAnnouncement(input: {
  title: string;
  body: string;
  published?: boolean;
}): Promise<Announcement> {
  const { data: authData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("announcements")
    .insert({
      title: input.title.trim() || "Pengumuman Harian",
      body: input.body.trim(),
      created_by: authData.user?.id ?? null,
      is_deleted: false,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function updateAnnouncement(
  id: string,
  input: Partial<{ title: string; body: string; published: boolean }>,
): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update(input)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update({ is_deleted: true })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
export async function updateAnnouncement(
  id: string,
  input: Partial<{ title: string; body: string; published: boolean }>,
): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update(input)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update({ is_deleted: true })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
