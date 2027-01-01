import { redirect } from "next/navigation";
import { getAuthUser, getMemberForUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel } from "@/lib/order-status";
import { AccountCart } from "./account-cart";

export default async function MyAccountPage() {
  const user = await getAuthUser();
  const member = user ? await getMemberForUser(user.id) : null;
  if (!member) redirect("/wp-login.php?redirect_to=/my-account");

  const admin = createAdminClient();
  const { data: orders } = await admin
    .from("orders")
    .select("*")
    .eq("member_id", member.id)
    .eq("site_id", member.site_id)
    .order("created_at", { ascending: false });

  const orderIds = (orders || []).map((order) => order.id);
  const { data: items } = orderIds.length
    ? await admin.from("order_items").select("*").in("order_id", orderIds)
    : { data: [] };

  return (
    <div className="zk-account-main">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div>
          <h1>會員資料</h1>
        </div>
        <form action="/api/auth/logout?next=/" method="post">
          <button className="zk-account-logout" type="submit">
            登出
          </button>
        </form>
      </div>

      <section className="zk-account-card">
        <h2>帳號資料</h2>
        <dl style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <div>
            <dt style={{ color: "#64748b" }}>使用者名稱</dt>
            <dd style={{ margin: 0 }}>{member.username || "未設定"}</dd>
          </div>
          <div>
            <dt style={{ color: "#64748b" }}>Email</dt>
            <dd style={{ margin: 0 }}>{member.email}</dd>
          </div>
        </dl>
      </section>

      <section className="zk-account-card">
        <h2>目前購物車</h2>
        <AccountCart />
      </section>

      <section className="zk-account-card">
        <h2>購買紀錄</h2>
        {!orders?.length ? (
          <p>尚無購買紀錄。</p>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            {orders.map((order) => {
              const orderItems = (items || []).filter((item) => item.order_id === order.id);
              return (
                <article key={order.id} style={{ border: "1px solid #e5e7eb", padding: 16 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>{order.order_no}</p>
                    <p style={{ margin: 0 }}>{orderStatusLabel(order.status)}</p>
                  </div>
                  <p style={{ margin: "6px 0 0", color: "#64748b" }}>{new Date(order.created_at).toLocaleString("zh-HK")}</p>
                  <ul style={{ margin: "12px 0 0", paddingLeft: 18 }}>
                    {orderItems.map((item) => (
                      <li key={item.id}>
                        {item.name} × {item.quantity} · {formatMoney(Number(item.line_total), order.currency)}
                      </li>
                    ))}
                  </ul>
                  <p style={{ margin: "12px 0 0", fontWeight: 600 }}>合計 {formatMoney(Number(order.subtotal), order.currency)}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
