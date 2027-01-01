import { createAdminClient } from "@/lib/supabase-admin";
import { createServerSupabase } from "@/lib/supabase-server";
import { memberAuthEmail } from "@/lib/crypto";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { redirectTo } from "@/lib/redirect";
import { memberNext } from "@/lib/safe-next";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return redirectTo(request, "/setup");
  }

  const form = await request.formData();
  const siteCode = String(form.get("site") || "A").toUpperCase();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const username = String(form.get("username") || form.get("full_name") || email.split("@")[0] || "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") || "");
  const fullName = String(form.get("full_name") || username);
  const next = memberNext(String(form.get("next") || form.get("redirect_to") || ""));
  const lang = String(form.get("wp_lang") || "en_US");
  const fail = `/wp-login.php?action=register&error=1&wp_lang=${encodeURIComponent(lang)}&redirect_to=${encodeURIComponent(next)}`;
  const site = await getSiteByCode(siteCode);

  if (!site || site.status !== "active" || !email || !username || password.length < 6) {
    return redirectTo(request, fail);
  }

  const admin = createAdminClient();
  const { data: existingName } = await admin
    .from("members")
    .select("id")
    .eq("site_id", site.id)
    .ilike("username", username)
    .maybeSingle();
  if (existingName) return redirectTo(request, fail);

  const authEmail = memberAuthEmail(siteCode, email);
  const { data, error } = await admin.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    return redirectTo(request, fail);
  }

  await admin.from("profiles").insert({
    id: data.user.id,
    role: "member",
    site_id: site.id,
    email,
    full_name: fullName,
  });

  const memberRow: Record<string, string> = {
    site_id: site.id,
    auth_user_id: data.user.id,
    email,
    full_name: fullName,
  };
  memberRow.username = username;
  const { error: memberError } = await admin.from("members").insert(memberRow);
  if (memberError) {
    await admin.from("members").insert({
      site_id: site.id,
      auth_user_id: data.user.id,
      email,
      full_name: fullName,
    });
  }

  const supabase = await createServerSupabase();
  await supabase.auth.signInWithPassword({ email: authEmail, password });
  return redirectTo(request, next);
}
