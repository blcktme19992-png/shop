import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUSES, normalizeOrderStatus, orderStatusLabel } from "@/lib/order-status";

export default async function MerchantOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const profile = await requireProfile(["merchant"]);
  const raw = await searchParams;
  const error = Array.isArray(raw.error) ? raw.error[0] : raw.error;
  const admin = createAdminClient();
  const { data: orders } = await admin
    .from("orders")
    .select("*")
    .eq("site_id", profile.site_id)
    .order("created_at", { ascending: false });

  const orderIds = (orders || []).map((order) => order.id);
  const { data: items } = orderIds.length
    ? await admin.from("order_items").select("*").in("order_id", orderIds)
    : { data: [] };

  return (
    <div>
      <h2 className="text-2xl font-semibold">本站訂單</h2>
      <p className="mt-2 text-sm text-stone-500">可查看購買紀錄，並修改訂單狀態。</p>
      {error === "status" ? (
        <p className="mt-2 text-sm text-red-700">訂單狀態更新失敗。請先在 Supabase 執行 schema.sql 最下面的訂單狀態 SQL。</p>
      ) : null}
      <div className="mt-4 space-y-4">
        {(orders || []).map((order) => {
          const orderItems = (items || []).filter((item) => item.order_id === order.id);
          const billing = (order.billing || {}) as Record<string, string>;
          return (
            <article key={order.id} className="rounded border p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{order.order_no}</p>
                  <p className="mt-1 text-stone-500">
                    {new Date(order.created_at).toLocaleString("zh-HK")} · {orderStatusLabel(order.status)}
                  </p>
                  <p className="mt-1">
                    {order.customer_name || "未填姓名"} · {order.customer_email || "無 Email"}
                    {order.member_id ? " · 會員訂單" : " · 訪客訂單"}
                  </p>
                </div>
                <form action="/api/merchant/orders" method="post" className="flex items-center gap-2">
                  <input type="hidden" name="order_id" value={order.id} />
                  <select name="status" defaultValue={normalizeOrderStatus(order.status)} className="rounded border px-2 py-1">
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {orderStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                  <button className="rounded bg-stone-900 px-3 py-1 text-white">更新狀態</button>
                </form>
              </div>

              <ul className="mt-3 space-y-1">
                {orderItems.map((item) => (
                  <li key={item.id}>
                    {item.name} × {item.quantity} · {formatMoney(Number(item.line_total), order.currency)}
                  </li>
                ))}
              </ul>

              <p className="mt-3 font-medium">合計 {formatMoney(Number(order.subtotal), order.currency)}</p>
              <p className="mt-2 text-stone-600">
                收件：{[billing.billing_address_1, billing.billing_city, billing.billing_state, billing.billing_postcode, billing.billing_country]
                  .filter(Boolean)
                  .join(", ") || "未填地址"}
                {order.customer_phone ? ` · ${order.customer_phone}` : ""}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
