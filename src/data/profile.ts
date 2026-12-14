import { supabase } from "@/lib/supabase";

export type UserRole = "admin" | "user";
export type AccountStatus = "active" | "suspended";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  email?: string | null;
  account_status?: AccountStatus;
  notify_email?: boolean;
  rows_per_page?: number;
  reduce_motion?: boolean;
  last_sign_in_at?: string | null;
  balance?: number;
}

interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: string | null;
  created_at: string;
}

export interface UserSettings {
  user_id: string;
  account_status: AccountStatus;
  notify_email: boolean;
  rows_per_page: number;
  reduce_motion: boolean;
  last_sign_in_at: string | null;
  balance: number;
}

type UserSettingsRow = UserSettings;

function fail(error: unknown): never {
  if (error && typeof error === "object" && "message" in error) {
    const msg = String((error as { message?: unknown }).message ?? "");
    const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
    throw new Error(code ? `[${code}] ${msg}` : msg || "Terjadi kesalahan database.");
  }
  throw new Error(error instanceof Error ? error.message : String(error));
}

function toProfile(
  row: ProfileRow,
  settings: UserSettingsRow | null,
  email: string | null,
  fallbackLastSignIn: string | null,
): Profile {
  return {
    id: row.id,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    role: row.role === "admin" ? "admin" : "user",
    created_at: row.created_at,
    email,
    account_status: settings?.account_status ?? "active",
    notify_email: settings?.notify_email ?? true,
    rows_per_page: settings?.rows_per_page ?? 10,
    reduce_motion: settings?.reduce_motion ?? false,
    last_sign_in_at: settings?.last_sign_in_at ?? fallbackLastSignIn,
    balance: Number(settings?.balance ?? 0),
  };
}

async function fetchSettings(userId: string): Promise<UserSettingsRow | null> {
  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .or("is_deleted.eq.false,is_deleted.is.null")
    .maybeSingle();
  if (error) fail(error);
  return (data as UserSettingsRow | null) ?? null;
}

export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  let settings = await fetchSettings(userId);
  if (!settings) {
    const { error: ensureError } = await supabase.rpc("ensure_user_settings");
    if (!ensureError) {
      settings = await fetchSettings(userId);
    }
  }
  return settings;
}

export async function updateUserSettings(
  userId: string,
  patch: {
    notify_email?: boolean;
    rows_per_page?: number;
    reduce_motion?: boolean;
    last_sign_in_at?: string;
  },
): Promise<UserSettings> {
  const { data, error } = await supabase
    .from("user_settings")
    .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" })
    .select("*")
    .single();
  if (error) fail(error);
  return data as UserSettings;
}

export async function getMyProfile(): Promise<Profile> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  const user = authData.user;
  if (!user) throw new Error("Not authenticated");

  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .or("is_deleted.eq.false,is_deleted.is.null")
    .maybeSingle();
  if (profileError) fail(profileError);
  if (!profileData) throw new Error("Profile not found");

  let settings = await fetchSettings(user.id);
  if (!settings) {
    const { error: ensureError } = await supabase.rpc("ensure_user_settings");
    if (ensureError) fail(ensureError);
    settings = await fetchSettings(user.id);
  }

  const row = profileData as ProfileRow;
  return toProfile(row, settings, row.email ?? user.email ?? null, user.last_sign_in_at ?? null);
}
export async function updateMyProfile(patch: {
  full_name?: string;
  avatar_url?: string | null;
}): Promise<void> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  if (!authData.user) throw new Error("Not authenticated");
  const { error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", authData.user.id);
  if (error) fail(error);
}

export async function updateMySettings(patch: {
  notify_email?: boolean;
  rows_per_page?: number;
  reduce_motion?: boolean;
  last_sign_in_at?: string;
}): Promise<void> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) fail(authError);
  if (!authData.user) throw new Error("Not authenticated");
  const { error } = await supabase
    .from("user_settings")
    .upsert({ user_id: authData.user.id, ...patch }, { onConflict: "user_id" });
  if (error) fail(error);
}

export async function bootstrapAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc("bootstrap_first_admin");
  if (error) fail(error);
  return Boolean(data);
}

export async function listProfiles(): Promise<Profile[]> {
  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .or("is_deleted.eq.false,is_deleted.is.null")
    .order("created_at", { ascending: false });
  if (profileError) fail(profileError);

  const { data: settingsData, error: settingsError } = await supabase
    .from("user_settings")
    .select("*")
    .or("is_deleted.eq.false,is_deleted.is.null");
  if (settingsError) fail(settingsError);

  const settingsByUser = new Map<string, UserSettingsRow>();
  for (const row of (settingsData ?? []) as UserSettingsRow[]) {
    settingsByUser.set(row.user_id, row);
  }

  return ((profileData ?? []) as ProfileRow[]).map((row) =>
    toProfile(row, settingsByUser.get(row.id) ?? null, row.email ?? null, null),
  );
}

export interface MemberRow {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  account_status: AccountStatus;
  created_at: string;
  deposits_total: number;
  deposits_pending: number;
  balance: number;
}

export async function listMembers(): Promise<MemberRow[]> {
  const { data, error } = await supabase.rpc("admin_list_members");
  if (error) fail(error);
  return ((data ?? []) as MemberRow[]).map((row) => ({
    ...row,
    role: row.role === "admin" ? "admin" : "user",
    account_status: row.account_status === "suspended" ? "suspended" : "active",
    deposits_total: Number(row.deposits_total ?? 0),
    deposits_pending: Number(row.deposits_pending ?? 0),
    balance: Number(row.balance ?? 0),
  }));
}

export async function setUserRole(id: string, role: UserRole): Promise<void> {
  const { error } = await supabase.rpc("admin_set_user_role", {
    _target: id,
    _role: role,
  });
  if (error) fail(error);
}

export async function setAccountStatus(
  id: string,
  status: AccountStatus,
): Promise<void> {
  const { error } = await supabase.rpc("admin_set_account_status", {
    _target: id,
    _status: status,
  });
  if (error) fail(error);
}

export async function countDepositsByUser(): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from("gmail_deposits")
    .select("user_id")
    .or("is_deleted.eq.false,is_deleted.is.null");
  if (error) fail(error);

  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as { user_id: string }[]) {
    counts[row.user_id] = (counts[row.user_id] ?? 0) + 1;
  }
  return counts;
}
