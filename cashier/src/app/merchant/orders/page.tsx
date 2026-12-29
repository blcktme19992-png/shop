import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";

export default async function MerchantOrdersPage() {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data: orders } = await admin
    .from("orders")
    .select("*")
    .eq("site_id", profile.site_id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <h2 className="text-2xl font-semibold">本站訂單</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {(orders || []).map((order) => (
          <li key={order.id} className="rounded border px-3 py-2">
            {order.order_no} · {order.status} · {formatMoney(Number(order.subtotal), order.currency)} · 應得{" "}
            {formatMoney(Number(order.merchant_amount), order.currency)}
            {order.customer_email ? ` · ${order.customer_email}` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
