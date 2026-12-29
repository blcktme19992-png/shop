import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured, getAppUrl } from "@/lib/env";
import { makeOrderNo, toMoney } from "@/lib/money";
import { snapshotFees } from "@/lib/fees";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const body = (await request.json()) as {
    site?: string;
    items?: { name: string; quantity: number; unit_price: number; sku?: string }[];
  };
  const site = await getSiteByCode(body.site || "");
  if (!site || site.status !== "active") {
    return NextResponse.json({ error: "找不到示範網站" }, { status: 404 });
  }

  const items = body.items || [];
  let subtotal = 0;
  const orderItems = items.map((item) => {
    const line = toMoney(item.unit_price * item.quantity);
    subtotal = toMoney(subtotal + line);
    return {
      sku: item.sku || null,
      name: item.name,
      unit_price: item.unit_price,
      quantity: item.quantity,
      line_total: line,
    };
  });

  const fees = await snapshotFees(site, subtotal);
  const admin = createAdminClient();
  const { data: order, error } = await admin
    .from("orders")
    .insert({
      order_no: makeOrderNo(),
      site_id: site.id,
      status: "pending",
      currency: site.currency,
      subtotal,
      fee_percent: fees.fee_percent,
      fee_fixed: fees.fee_fixed,
      platform_fee: fees.platformFee,
      merchant_amount: fees.merchantAmount,
      success_url: `/demo/${site.code.toLowerCase()}?paid=1`,
      cancel_url: `/demo/${site.code.toLowerCase()}`,
      source: "demo",
    })
    .select("*")
    .single();

  if (error || !order) {
    return NextResponse.json({ error: "建立訂單失敗" }, { status: 500 });
  }

  await admin.from("order_items").insert(orderItems.map((item) => ({ ...item, order_id: order.id })));
  return NextResponse.json({ checkout_url: `${getAppUrl()}/checkout/${order.id}` });
}
