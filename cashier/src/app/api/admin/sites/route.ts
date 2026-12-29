import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { generateApiKey } from "@/lib/crypto";
import { redirectTo } from "@/lib/redirect";

export async function POST(request: Request) {
  await requireProfile(["platform_admin"]);
  const form = await request.formData();
  const action = String(form.get("action") || "");
  const admin = createAdminClient();

  if (action === "create") {
    const code = String(form.get("code") || "").trim().toUpperCase();
    const key = generateApiKey(code);
    await admin.from("sites").insert({
      code,
      name: String(form.get("name") || code),
      kind: "franchise",
      currency: String(form.get("currency") || "USD"),
      fee_percent: Number(form.get("fee_percent") || 3),
      fee_fixed: Number(form.get("fee_fixed") || 0),
      api_key_hash: key.hash,
      api_key_prefix: key.prefix,
      status: "active",
    });
    return redirectTo(request, "/admin/sites");
  }

  const id = String(form.get("id") || "");
  if (action === "rotate_key") {
    const { data: site } = await admin.from("sites").select("code").eq("id", id).maybeSingle();
    const key = generateApiKey(site?.code || "SITE");
    await admin.from("sites").update({ api_key_hash: key.hash, api_key_prefix: key.prefix }).eq("id", id);
    return redirectTo(request, "/admin/sites");
  }

  await admin
    .from("sites")
    .update({
      currency: String(form.get("currency") || "USD"),
      fee_percent: Number(form.get("fee_percent") || 0),
      fee_fixed: Number(form.get("fee_fixed") || 0),
      status: String(form.get("status") || "active"),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return redirectTo(request, "/admin/sites");
}
