import { supabase } from "@/lib/supabase";

export interface Announcement {
  id: string;
  title: string;
  body: string;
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
