import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";

export default async function AdminOrdersPage() {
  const admin = createAdminClient();
  const { data: orders } = await admin.from("orders").select("*, sites(code, name)").order("created_at", { ascending: false });

  return (
    <div>
      <h2 className="text-2xl font-semibold">全部訂單</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2">訂單</th>
              <th>網站</th>
              <th>狀態</th>
              <th>金額</th>
              <th>抽成</th>
              <th>應付網站</th>
            </tr>
          </thead>
          <tbody>
            {(orders || []).map((order) => (
              <tr key={order.id} className="border-b">
                <td className="py-2">{order.order_no}</td>
                <td>{order.sites?.code}</td>
                <td>{orderStatusLabel(order.status)}</td>
                <td>{formatMoney(Number(order.subtotal), order.currency)}</td>
                <td>{formatMoney(Number(order.platform_fee), order.currency)}</td>
                <td>{formatMoney(Number(order.merchant_amount), order.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
