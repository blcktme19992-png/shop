import { createAdminClient } from "./supabase-admin";
import { writePaidLedger } from "./fees";
import { queueEmail } from "./mail";
import type { Order, Product, Site } from "./types";

export async function markOrderFailed(order: Order) {
  const admin = createAdminClient();
  await admin.from("payments").insert({
    order_id: order.id,
    provider: "mock",
    status: "failed",
    amount: order.subtotal,
    currency: order.currency,
    raw_payload: { mock: true, result: "fail" },
  });
  await admin.from("orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);
}

export async function markOrderPaid(order: Order) {
  const admin = createAdminClient();
  const { data: items } = await admin.from("order_items").select("*").eq("order_id", order.id);

  for (const item of items || []) {
    if (!item.product_id) continue;
    const { data: product } = await admin.from("products").select("*").eq("id", item.product_id).maybeSingle();
    const currentProduct = product as Product | null;
    if (!currentProduct) continue;
    if (!currentProduct.stock_unlimited) {
      if (currentProduct.stock_qty < item.quantity) {
        throw new Error(`${currentProduct.name} 庫存不足`);
      }
      await admin
        .from("products")
        .update({ stock_qty: currentProduct.stock_qty - item.quantity, updated_at: new Date().toISOString() })
        .eq("id", currentProduct.id);
    }
  }

  await admin.from("payments").insert({
    order_id: order.id,
    provider: "mock",
    status: "succeeded",
    amount: order.subtotal,
    currency: order.currency,
    raw_payload: { mock: true, result: "success" },
  });

  await admin
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", order.id);

  await writePaidLedger(
    order.id,
    order.site_id,
    order.currency,
    Number(order.subtotal),
    Number(order.platform_fee),
    Number(order.merchant_amount),
  );

  await sendOrderEmails(order, items || []);
}

async function sendOrderEmails(
  order: Order,
  items: { name: string; quantity: number; line_total: number }[],
) {
  const admin = createAdminClient();
  const { data: siteData } = await admin.from("sites").select("*").eq("id", order.site_id).maybeSingle();
  const site = siteData as Site | null;
  const lines = items.map((item) => `${item.name} × ${item.quantity} — ${item.line_total}`).join("\n");
  const body = [
    `Thank you. Your order has been received.`,
    `Order: ${order.order_no}`,
    `Total: ${order.currency} ${order.subtotal}`,
    "",
    lines,
    "",
    order.customer_name ? `Name: ${order.customer_name}` : "",
    order.customer_email ? `Email: ${order.customer_email}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (order.customer_email) {
    await queueEmail({
      siteId: order.site_id,
      orderId: order.id,
      to: order.customer_email,
      subject: `Order ${order.order_no} received`,
      body,
      kind: "order_buyer",
    });
  }

  const merchantEmail = site?.notify_email?.trim();
  if (merchantEmail) {
    await queueEmail({
      siteId: order.site_id,
      orderId: order.id,
      to: merchantEmail,
      subject: `New order ${order.order_no}`,
      body,
      kind: "order_merchant",
    });
  }
}
