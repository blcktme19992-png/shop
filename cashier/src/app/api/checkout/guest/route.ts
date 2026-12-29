import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getAuthUser, getMemberForUser, getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { makeOrderNo, toMoney } from "@/lib/money";
import { snapshotFees } from "@/lib/fees";
import { markOrderFailed, markOrderPaid } from "@/lib/fulfill";
import type { Product } from "@/lib/types";

type CartItem = { slug: string; quantity: number };
type Billing = Record<string, string>;

const BILLING_KEYS = [
  "billing_first_name",
  "billing_last_name",
  "billing_country",
  "billing_address_1",
  "billing_address_2",
  "billing_city",
  "billing_state",
  "billing_postcode",
  "billing_phone",
  "billing_email",
  "shipping_first_name",
  "shipping_last_name",
  "shipping_country",
  "shipping_address_1",
  "shipping_address_2",
  "shipping_city",
  "shipping_state",
  "shipping_postcode",
  "order_comments",
  "ship_to_different_address",
];

function cleanBilling(input: Billing | undefined) {
  const billing: Billing = {};
  for (const key of BILLING_KEYS) {
    billing[key] = String(input?.[key] || "").trim();
  }
  return billing;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const site = await getSiteByCode("A");
  if (!site || site.status !== "active") {
    return NextResponse.json({ error: "找不到網站" }, { status: 404 });
  }

  const body = (await request.json()) as {
    items?: CartItem[];
    billing?: Billing;
    result?: "success" | "fail";
  };
  const items = (body.items || []).filter((item) => item.slug && item.quantity > 0);
  const billing = cleanBilling(body.billing);
  const email = billing.billing_email.toLowerCase();

  if (!items.length) return NextResponse.json({ error: "購物車是空的" }, { status: 400 });
  if (!email || !billing.billing_first_name || !billing.billing_last_name) {
    return NextResponse.json({ error: "請填寫帳單資料與 Email" }, { status: 400 });
  }

  const admin = createAdminClient();
  const slugs = items.map((item) => item.slug);
  const { data: products } = await admin.from("products").select("*").eq("site_id", site.id).in("slug", slugs);
  const productMap = new Map((products as Product[] | null)?.map((product) => [product.slug, product]));

  const orderItems = [];
  let subtotal = 0;
  for (const item of items) {
    const product = productMap.get(item.slug);
    if (!product || !product.published) {
      return NextResponse.json({ error: `商品無法購買：${item.slug}` }, { status: 400 });
    }
    if (!product.stock_unlimited && product.stock_qty < item.quantity) {
      return NextResponse.json({ error: `${product.name} 庫存不足` }, { status: 400 });
    }
    const line = toMoney(Number(product.price) * item.quantity);
    subtotal = toMoney(subtotal + line);
    orderItems.push({
      product_id: product.id,
      sku: product.sku,
      name: product.name,
      unit_price: Number(product.price),
      quantity: item.quantity,
      line_total: line,
    });
  }

  const user = await getAuthUser();
  const member = user ? await getMemberForUser(user.id) : null;
  const fees = await snapshotFees(site, subtotal);
  const customerName = `${billing.billing_first_name} ${billing.billing_last_name}`.trim();

  const insertRow: Record<string, unknown> = {
    order_no: makeOrderNo(),
    site_id: site.id,
    member_id: member && member.site_id === site.id ? member.id : null,
    status: "pending",
    currency: site.currency,
    subtotal,
    fee_percent: fees.fee_percent,
    fee_fixed: fees.fee_fixed,
    platform_fee: fees.platformFee,
    merchant_amount: fees.merchantAmount,
    success_url: "/checkout/order-received/",
    cancel_url: "/checkout/",
    source: "storefront",
    customer_email: email,
    customer_name: customerName,
    customer_phone: billing.billing_phone,
    billing,
  };

  let { data: order, error } = await admin.from("orders").insert(insertRow).select("*").single();
  if (error) {
    const fallback = { ...insertRow };
    delete fallback.customer_email;
    delete fallback.customer_name;
    delete fallback.customer_phone;
    delete fallback.billing;
    const retry = await admin.from("orders").insert(fallback).select("*").single();
    order = retry.data;
    error = retry.error;
  }

  if (error || !order) {
    return NextResponse.json({ error: "建立訂單失敗" }, { status: 500 });
  }

  await admin.from("order_items").insert(orderItems.map((item) => ({ ...item, order_id: order.id })));

  if (body.result === "fail") {
    await markOrderFailed(order);
    return NextResponse.json({ status: "failed", error: "付款失敗，請再試一次。" });
  }

  try {
    await markOrderPaid({
      ...order,
      customer_email: order.customer_email || email,
      customer_name: order.customer_name || customerName,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "付款失敗" }, { status: 400 });
  }

  return NextResponse.json({
    status: "paid",
    orderNo: order.order_no,
    redirect: `/checkout/order-received/?order=${encodeURIComponent(order.order_no)}`,
  });
}
