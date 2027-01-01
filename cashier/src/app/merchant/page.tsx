import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";
import { StatCard } from "@/components/shell";
import type { Site } from "@/lib/types";

export default async function MerchantHomePage() {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data: siteData } = await admin.from("sites").select("*").eq("id", profile.site_id).maybeSingle();
  const site = siteData as Site;
  const { data: orders } = await admin.from("orders").select("*").eq("site_id", site.id).in("status", ["paid", "shipping", "shipped"]);
  const sales = (orders || []).reduce((sum, order) => sum + Number(order.subtotal), 0);
  const payable = (orders || []).reduce((sum, order) => sum + Number(order.merchant_amount), 0);

  return (
    <div>
      <h2 className="text-2xl font-semibold">總覽</h2>
      <p className="mt-2 text-sm text-stone-500">
        目前費率：{site.fee_percent}% + {site.fee_fixed}，幣別 {site.currency}
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <StatCard label="已付款成交" value={formatMoney(sales, site.currency)} />
        <StatCard label="應得金額" value={formatMoney(payable, site.currency)} />
      </div>
    </div>
  );
}
