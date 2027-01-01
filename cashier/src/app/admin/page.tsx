import { StatCard } from "@/components/shell";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";

export default async function AdminHomePage() {
  const admin = createAdminClient();
  const [{ count: siteCount }, { count: orderCount }, { data: paidOrders }] = await Promise.all([
    admin.from("sites").select("*", { count: "exact", head: true }),
    admin.from("orders").select("*", { count: "exact", head: true }),
    admin.from("orders").select("subtotal, platform_fee, currency").in("status", ["paid", "shipping", "shipped"]),
  ]);

  const sales = (paidOrders || []).reduce((sum, order) => sum + Number(order.subtotal), 0);
  const fees = (paidOrders || []).reduce((sum, order) => sum + Number(order.platform_fee), 0);

  return (
    <div>
      <h2 className="text-2xl font-semibold">總覽</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <StatCard label="網站數" value={String(siteCount || 0)} />
        <StatCard label="訂單數" value={String(orderCount || 0)} />
        <StatCard label="已付款成交" value={formatMoney(sales, "HKD")} />
        <StatCard label="平台抽成" value={formatMoney(fees, "HKD")} />
      </div>
    </div>
  );
}
