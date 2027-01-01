import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase-admin";
import { getAuthUser, getMemberForUser, getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import { canPayStatus, orderStatusLabel } from "@/lib/order-status";
import type { Order, Site } from "@/lib/types";
import { CheckoutActions } from "./pay-buttons";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) redirect("/setup");
  const { id } = await params;
  const admin = createAdminClient();
  const { data } = await admin.from("orders").select("*").eq("id", id).maybeSingle();
  const order = data as Order | null;
  if (!order) redirect("/");

  const { data: siteData } = await admin.from("sites").select("*").eq("id", order.site_id).maybeSingle();
  const site = siteData as Site;
  const { data: items } = await admin.from("order_items").select("*").eq("order_id", order.id);

  const user = await getAuthUser();
  const member = user ? await getMemberForUser(user.id) : null;
  const loggedIn = Boolean(member && member.site_id === order.site_id);

  if (!loggedIn) {
    redirect(`/wp-login.php?redirect_to=${encodeURIComponent(`/checkout/${order.id}`)}`);
  }

  if (!order.member_id && member) {
    await admin.from("orders").update({ member_id: member.id }).eq("id", order.id);
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      <p className="text-sm tracking-[0.2em] text-stone-500">收銀台</p>
      <h1 className="mt-2 text-3xl font-semibold">確認付款</h1>
      <p className="mt-2 text-stone-600">來源網站：{site.name}</p>
      <div className="mt-6 rounded-xl bg-white p-5 shadow-sm">
        <p className="text-sm text-stone-500">訂單編號 {order.order_no}</p>
        <ul className="mt-4 space-y-2">
          {(items || []).map((item) => (
            <li key={item.id} className="flex justify-between text-sm">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>{formatMoney(Number(item.line_total), order.currency)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-right text-xl font-semibold">
          合計 {formatMoney(Number(order.subtotal), order.currency)}
        </p>
        <p className="mt-2 text-sm text-stone-500">目前為模擬付款，正式信用卡通道之後再串接。</p>
        {canPayStatus(order.status) ? (
          <CheckoutActions orderId={order.id} />
        ) : (
          <p className="mt-4">此訂單狀態：{orderStatusLabel(order.status)}</p>
        )}
      </div>
    </main>
  );
}
