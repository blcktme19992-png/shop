import { NextResponse } from "next/server";
import { getAuthUser, getMemberForUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "請先登入" }, { status: 401 });
  const member = await getMemberForUser(user.id);
  if (!member) return NextResponse.json({ error: "請先登入" }, { status: 401 });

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

  return NextResponse.json({
    member: {
      email: member.email,
      username: member.username,
      full_name: member.full_name,
    },
    orders: (orders || []).map((order) => ({
      ...order,
      items: (items || []).filter((item) => item.order_id === order.id),
    })),
  });
}
