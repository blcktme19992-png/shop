import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";
import type { Site } from "@/lib/types";

export default async function MerchantLedgerPage() {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data: siteData } = await admin.from("sites").select("*").eq("id", profile.site_id).maybeSingle();
  const site = siteData as Site;
  const { data: orders } = await admin.from("orders").select("*").eq("site_id", site.id).in("status", ["paid", "shipping", "shipped"]);
  const sales = (orders || []).reduce((sum, order) => sum + Number(order.subtotal), 0);
  const fees = (orders || []).reduce((sum, order) => sum + Number(order.platform_fee), 0);
  const payable = (orders || []).reduce((sum, order) => sum + Number(order.merchant_amount), 0);

  return (
    <div>
      <h2 className="text-2xl font-semibold">本站帳務</h2>
      <div className="mt-4 space-y-2">
        <p>成交 {formatMoney(sales, site.currency)}</p>
        <p>平台抽成 {formatMoney(fees, site.currency)}</p>
        <p>應得金額 {formatMoney(payable, site.currency)}</p>
      </div>
    </div>
  );
}
