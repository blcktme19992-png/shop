import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { redirectTo } from "@/lib/redirect";

export async function POST(request: Request) {
  const profile = await requireProfile(["merchant"]);
  const form = await request.formData();
  const admin = createAdminClient();
  const id = String(form.get("id") || "");

  const { data: product } = await admin.from("products").select("site_id").eq("id", id).maybeSingle();
  if (!product || product.site_id !== profile.site_id) {
    return redirectTo(request, "/merchant/products");
  }

  await admin
    .from("products")
    .update({
      price: Number(form.get("price") || 0),
      published: String(form.get("published")) === "1",
      stock_unlimited: String(form.get("stock_unlimited")) === "1",
      stock_qty: Number(form.get("stock_qty") || 0),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  return redirectTo(request, "/merchant/products");
}
