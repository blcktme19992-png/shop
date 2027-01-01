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
    <main className="mx-auto min-h-screen max-w-4xl bg-white px-4 py-10 text-stone-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-stone-500">
            <a href="/">ZULKANIA</a>
          </p>
          <h1 className="mt-1 text-3xl font-semibold">會員資料</h1>
        </div>
        <form action="/api/auth/logout?next=/" method="post">
          <button className="rounded border px-3 py-2 text-sm">登出</button>
        </form>
      </div>

      <section className="mt-8 rounded border p-5">
        <h2 className="text-xl font-semibold">帳號資料</h2>
        <dl className="mt-3 grid gap-2 text-sm md:grid-cols-2">
          <div>
            <dt className="text-stone-500">使用者名稱</dt>
            <dd>{member.username || "未設定"}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Email</dt>
            <dd>{member.email}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded border p-5">
        <h2 className="text-xl font-semibold">目前購物車</h2>
        <div className="mt-3">
          <AccountCart />
        </div>
      </section>

      <section className="mt-6 rounded border p-5">
        <h2 className="text-xl font-semibold">購買紀錄</h2>
        {!orders?.length ? (
          <p className="mt-3 text-sm text-stone-600">尚無購買紀錄。</p>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => {
              const orderItems = (items || []).filter((item) => item.order_id === order.id);
              return (
                <article key={order.id} className="rounded border p-4 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-semibold">{order.order_no}</p>
                    <p>{orderStatusLabel(order.status)}</p>
                  </div>
                  <p className="mt-1 text-stone-500">{new Date(order.created_at).toLocaleString("zh-HK")}</p>
                  <ul className="mt-3 space-y-1">
                    {orderItems.map((item) => (
                      <li key={item.id}>
                        {item.name} × {item.quantity} · {formatMoney(Number(item.line_total), order.currency)}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 font-medium">合計 {formatMoney(Number(order.subtotal), order.currency)}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
