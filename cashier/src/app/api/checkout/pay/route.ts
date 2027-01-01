import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getAuthUser, getMemberForUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { markOrderFailed, markOrderPaid } from "@/lib/fulfill";
import { canPayStatus } from "@/lib/order-status";
import type { Order } from "@/lib/types";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const body = (await request.json()) as { orderId?: string; result?: "success" | "fail" };
  const admin = createAdminClient();
  const { data: order } = await admin.from("orders").select("*").eq("id", body.orderId).maybeSingle();
  const current = order as Order | null;

  if (!current) {
    return NextResponse.json({ error: "找不到訂單" }, { status: 404 });
  }

  if (current.member_id) {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "請先登入" }, { status: 401 });
    const member = await getMemberForUser(user.id);
    if (!member || current.member_id !== member.id) {
      return NextResponse.json({ error: "找不到訂單" }, { status: 404 });
    }
  } else if (!current.customer_email) {
    return NextResponse.json({ error: "找不到訂單" }, { status: 404 });
  }

  if (!canPayStatus(current.status)) {
    return NextResponse.json({ error: "訂單狀態不可付款" }, { status: 400 });
  }

  if (body.result === "fail") {
    await markOrderFailed(current);
    return NextResponse.json({ status: "failed", redirect: current.cancel_url || "/" });
  }

  try {
    await markOrderPaid(current);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "付款失敗" }, { status: 400 });
  }

  return NextResponse.json({ status: "paid", redirect: current.success_url || "/" });
}
