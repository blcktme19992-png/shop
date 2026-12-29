import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase-admin";
import { isSupabaseConfigured } from "@/lib/env";
import { redirectTo } from "@/lib/redirect";
import { safeNext } from "@/lib/safe-next";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return redirectTo(request, "/setup");
  }

  const form = await request.formData();
  const key = String(form.get("key") || "");
  const password = String(form.get("password") || "");
  const next = safeNext(String(form.get("redirect_to") || ""), "/");
  const lang = String(form.get("wp_lang") || "en_US");
  const fail = `/wp-login.php?action=rp&key=${encodeURIComponent(key)}&error=1&wp_lang=${encodeURIComponent(lang)}`;

  if (!key || password.length < 6) return redirectTo(request, fail);

  const admin = createAdminClient();
  const tokenHash = createHash("sha256").update(key).digest("hex");
  const { data: reset } = await admin.from("password_resets").select("*").eq("token_hash", tokenHash).maybeSingle();
  if (!reset || reset.used_at || new Date(reset.expires_at).getTime() < Date.now()) {
    return redirectTo(request, fail);
  }

  const { data: member } = await admin.from("members").select("*").eq("id", reset.member_id).maybeSingle();
  if (!member?.auth_user_id) return redirectTo(request, fail);

  const { error } = await admin.auth.admin.updateUserById(member.auth_user_id, { password });
  if (error) return redirectTo(request, fail);

  await admin.from("password_resets").update({ used_at: new Date().toISOString() }).eq("id", reset.id);
  return redirectTo(request, `/wp-login.php?wp_lang=${encodeURIComponent(lang)}&redirect_to=${encodeURIComponent(next)}`);
}
