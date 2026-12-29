import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { hashApiKey } from "@/lib/crypto";
import { isSupabaseConfigured, getAppUrl } from "@/lib/env";
import { makeOrderNo, toMoney } from "@/lib/money";
import { snapshotFees } from "@/lib/fees";
import type { Site } from "@/lib/types";

type IncomingItem = { name: string; quantity: number; unit_price: number; sku?: string };

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const auth = request.headers.get("authorization") || "";
  const apiKey = auth.replace(/^Bearer\s+/i, "").trim();
  if (!apiKey) return NextResponse.json({ error: "缺少 API 金鑰" }, { status: 401 });

  const admin = createAdminClient();
  const { data: site } = await admin.from("sites").select("*").eq("api_key_hash", hashApiKey(apiKey)).maybeSingle();
  const current = site as Site | null;
  if (!current || current.status !== "active") {
    return NextResponse.json({ error: "API 金鑰無效" }, { status: 401 });
  }

  const body = (await request.json()) as {
    items?: IncomingItem[];
    success_url?: string;
    cancel_url?: string;
    member_email?: string;
  };

  const items = (body.items || []).filter((item) => item.name && item.quantity > 0);
  if (!items.length) return NextResponse.json({ error: "沒有商品" }, { status: 400 });

  let memberId: string | null = null;
  if (body.member_email) {
    const { data: member } = await admin
      .from("members")
      .select("id")
      .eq("site_id", current.id)
      .eq("email", body.member_email.trim().toLowerCase())
      .maybeSingle();
    memberId = member?.id ?? null;
  }

  let subtotal = 0;
  const orderItems = items.map((item) => {
    const line = toMoney(Number(item.unit_price) * Number(item.quantity));
    subtotal = toMoney(subtotal + line);
    return {
      sku: item.sku || null,
      name: item.name,
      unit_price: Number(item.unit_price),
      quantity: Number(item.quantity),
      line_total: line,
    };
  });

  const fees = await snapshotFees(current, subtotal);
  const { data: order, error } = await admin
    .from("orders")
    .insert({
      order_no: makeOrderNo(),
      site_id: current.id,
      member_id: memberId,
      status: "pending",
      currency: current.currency,
      subtotal,
      fee_percent: fees.fee_percent,
      fee_fixed: fees.fee_fixed,
      platform_fee: fees.platformFee,
      merchant_amount: fees.merchantAmount,
      success_url: body.success_url || current.success_url,
      cancel_url: body.cancel_url || current.cancel_url,
      source: "api",
    })
    .select("*")
    .single();

  if (error || !order) {
    return NextResponse.json({ error: "建立收銀台訂單失敗" }, { status: 500 });
  }

  await admin.from("order_items").insert(orderItems.map((item) => ({ ...item, order_id: order.id })));

  return NextResponse.json({
    order_id: order.id,
    order_no: order.order_no,
    checkout_url: `${getAppUrl()}/checkout/${order.id}`,
    amount: subtotal,
    currency: current.currency,
  });
}
