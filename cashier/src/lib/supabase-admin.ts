import { createClient } from "@supabase/supabase-js";
import { getServiceRoleKey, getSupabaseUrl, isSupabaseConfigured } from "./env";

export function createAdminClient() {
  if (!isSupabaseConfigured()) {
    throw new Error("尚未設定 Supabase 環境變數");
  }

  return createClient(getSupabaseUrl(), getServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
