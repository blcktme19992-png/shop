import { createServerSupabase } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { memberAuthEmail } from "@/lib/crypto";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { redirectTo } from "@/lib/redirect";
import { memberNext, safeNext } from "@/lib/safe-next";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return redirectTo(request, "/setup");
  }

  const form = await request.formData();
  const mode = String(form.get("mode") || "staff");
  const password = String(form.get("password") || form.get("pwd") || "");
  const next = safeNext(String(form.get("next") || ""), "/");
  const lang = String(form.get("wp_lang") || "en_US");
  const supabase = await createServerSupabase();

  if (mode === "member") {
    const siteCode = String(form.get("site") || "A");
    const loginId = String(form.get("log") || form.get("email") || "").trim();
    const site = await getSiteByCode(siteCode);
    const memberDest = memberNext(String(form.get("next") || form.get("redirect_to") || ""));
    const fail = `/wp-login.php?error=1&wp_lang=${encodeURIComponent(lang)}&redirect_to=${encodeURIComponent(memberDest)}`;
    if (!site || !loginId) return redirectTo(request, fail);

    const admin = createAdminClient();
    let email = loginId.toLowerCase();
    if (!loginId.includes("@")) {
      const { data: member } = await admin
        .from("members")
        .select("email")
        .eq("site_id", site.id)
        .ilike("username", loginId)
        .maybeSingle();
      if (!member?.email) return redirectTo(request, fail);
      email = String(member.email).toLowerCase();
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: memberAuthEmail(siteCode, email),
      password,
    });
    if (error) return redirectTo(request, fail);

    const { data } = await supabase.auth.getUser();
    const { data: profile } = await admin.from("profiles").select("*").eq("id", data.user?.id).maybeSingle();
    if (!profile || profile.role !== "member" || profile.site_id !== site.id) {
      await supabase.auth.signOut();
      return redirectTo(request, fail);
    }
    return redirectTo(request, memberDest);
  }

  const email = String(form.get("email") || "").trim().toLowerCase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return redirectTo(request, "/login");

  const { data } = await supabase.auth.getUser();
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("*").eq("id", data.user?.id).maybeSingle();

  if (profile?.role === "platform_admin") {
    return redirectTo(request, "/admin");
  }
  if (profile?.role === "merchant") {
    return redirectTo(request, "/merchant");
  }

  await supabase.auth.signOut();
  return redirectTo(request, "/login");
}
