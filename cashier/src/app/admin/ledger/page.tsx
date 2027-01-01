import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";
import type { Site } from "@/lib/types";

export default async function AdminLedgerPage() {
  const admin = createAdminClient();
  const { data: sites } = await admin.from("sites").select("*").order("code");
  const { data: orders } = await admin.from("orders").select("*").in("status", ["paid", "shipping", "shipped"]);

  return (
    <div>
      <h2 className="text-2xl font-semibold">帳務分流</h2>
      <div className="mt-4 space-y-3">
        {((sites || []) as Site[]).map((site) => {
          const siteOrders = (orders || []).filter((order) => order.site_id === site.id);
          const sales = siteOrders.reduce((sum, order) => sum + Number(order.subtotal), 0);
          const fees = siteOrders.reduce((sum, order) => sum + Number(order.platform_fee), 0);
          const payable = siteOrders.reduce((sum, order) => sum + Number(order.merchant_amount), 0);
          return (
            <div key={site.id} className="rounded border p-4">
              <h3 className="font-semibold">
                {site.code} · {site.name}
              </h3>
              <p className="mt-2 text-sm">成交 {formatMoney(sales, site.currency)}</p>
              <p className="text-sm">平台抽成 {formatMoney(fees, site.currency)}</p>
              <p className="text-sm">網站應得 {formatMoney(payable, site.currency)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
