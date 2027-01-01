import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { ORDER_STATUSES } from "@/lib/order-status";
import { redirectTo } from "@/lib/redirect";

export async function POST(request: Request) {
  const profile = await requireProfile(["merchant"]);
  const form = await request.formData();
  const orderId = String(form.get("order_id") || "");
  const status = String(form.get("status") || "");

  if (!orderId || !ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) {
    return redirectTo(request, "/merchant/orders");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("site_id", profile.site_id);

  if (error) return redirectTo(request, "/merchant/orders?error=status");
  return redirectTo(request, "/merchant/orders");
}
