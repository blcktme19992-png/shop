import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { redirectTo } from "@/lib/redirect";

export async function POST(request: Request) {
  const profile = await requireProfile(["merchant"]);
  const form = await request.formData();
  const notifyEmail = String(form.get("notify_email") || "").trim().toLowerCase();
  const admin = createAdminClient();
  await admin
    .from("sites")
    .update({ notify_email: notifyEmail || null, updated_at: new Date().toISOString() })
    .eq("id", profile.site_id);
  return redirectTo(request, "/merchant/settings");
}
