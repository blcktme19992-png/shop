import { createHash, randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase-admin";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured, getAppUrl } from "@/lib/env";
import { redirectTo } from "@/lib/redirect";
import { safeNext } from "@/lib/safe-next";
import { queueEmail } from "@/lib/mail";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return redirectTo(request, "/setup");
  }

  const form = await request.formData();
  const loginId = String(form.get("user_login") || "").trim();
  const next = safeNext(String(form.get("redirect_to") || ""), "/");
  const lang = String(form.get("wp_lang") || "en_US");
  const fail = `/wp-login.php?action=lostpassword&error=1&wp_lang=${encodeURIComponent(lang)}&redirect_to=${encodeURIComponent(next)}`;
  const site = await getSiteByCode("A");
  if (!site || !loginId) return redirectTo(request, fail);

  const admin = createAdminClient();
  const query = admin.from("members").select("*").eq("site_id", site.id);
  const { data: member } = loginId.includes("@")
    ? await query.eq("email", loginId.toLowerCase()).maybeSingle()
    : await query.ilike("username", loginId).maybeSingle();

  if (!member) return redirectTo(request, fail);

  const token = randomBytes(24).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const { error } = await admin.from("password_resets").insert({
    member_id: member.id,
    token_hash: tokenHash,
    expires_at: expires,
  });
  if (error) return redirectTo(request, fail);

  const resetPath = `/wp-login.php?action=rp&key=${token}&wp_lang=${encodeURIComponent(lang)}&redirect_to=${encodeURIComponent(next)}`;
  const resetUrl = `${getAppUrl()}${resetPath}`;
  const mail = await queueEmail({
    siteId: site.id,
    to: member.email,
    subject: "Password reset",
    body: `Reset your password: ${resetUrl}`,
    kind: "password_reset",
  });

  const confirm = new URLSearchParams({
    action: "lostpassword",
    checkemail: "confirm",
    wp_lang: lang,
    redirect_to: next,
  });
  if (mail.status !== "sent") confirm.set("reset", resetPath);
  return redirectTo(request, `/wp-login.php?${confirm.toString()}`);
}
