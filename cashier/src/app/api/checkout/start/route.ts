import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getAuthUser, getMemberForUser, getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { makeOrderNo, toMoney } from "@/lib/money";
import { snapshotFees } from "@/lib/fees";
import type { Product } from "@/lib/types";

type CartItem = { slug: string; quantity: number };

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "請先登入會員" }, { status: 401 });

  const member = await getMemberForUser(user.id);
  const site = await getSiteByCode("A");
  if (!member || !site || member.site_id !== site.id) {
    return NextResponse.json({ error: "請使用 A 站會員登入" }, { status: 403 });
  }

  const body = (await request.json()) as { items?: CartItem[] };
  const items = (body.items || []).filter((item) => item.slug && item.quantity > 0);
  if (!items.length) return NextResponse.json({ error: "購物車是空的" }, { status: 400 });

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

  const fees = await snapshotFees(site, subtotal);
  const { data: order, error } = await admin
    .from("orders")
    .insert({
      order_no: makeOrderNo(),
      site_id: site.id,
      member_id: member.id,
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
    })
    .select("*")
    .single();

  if (error || !order) {
    return NextResponse.json({ error: "建立訂單失敗" }, { status: 500 });
  }

  await admin.from("order_items").insert(orderItems.map((item) => ({ ...item, order_id: order.id })));
  return NextResponse.json({ orderId: order.id, checkoutUrl: `/checkout/${order.id}` });
}
