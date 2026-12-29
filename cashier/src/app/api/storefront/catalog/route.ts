import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ready: false, products: [] });
  }

  const site = await getSiteByCode("A");
  if (!site) return NextResponse.json({ ready: true, products: [] });

  const admin = createAdminClient();
  const { data } = await admin
    .from("products")
    .select("id, slug, sku, name, price, currency, image_url, stock_unlimited, stock_qty, published")
    .eq("site_id", site.id)
    .range(0, 1999);

  return NextResponse.json({ ready: true, products: data || [] });
}
