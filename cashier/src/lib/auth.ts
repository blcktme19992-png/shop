import { redirect } from "next/navigation";
import { createAdminClient } from "./supabase-admin";
import { createServerSupabase } from "./supabase-server";
import { isSupabaseConfigured } from "./env";
import type { Member, Profile, Site } from "./types";

export async function getAuthUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function getProfile(): Promise<Profile | null> {
  const user = await getAuthUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function requireProfile(roles: Profile["role"][]) {
  if (!isSupabaseConfigured()) redirect("/setup");
  const profile = await getProfile();
  if (!profile || !roles.includes(profile.role)) {
    redirect("/login");
  }
  return profile;
}

export async function getSiteByCode(code: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("sites").select("*").eq("code", code.toUpperCase()).maybeSingle();
  return (data as Site | null) ?? null;
}

export async function getMemberForUser(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("members").select("*").eq("auth_user_id", userId).maybeSingle();
  return (data as Member | null) ?? null;
}
