import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ready: false });
  }

  const slug = new URL(request.url).searchParams.get("slug") || "";
  const site = await getSiteByCode("A");
  if (!site) return NextResponse.json({ ready: true, product: null });

  const admin = createAdminClient();
  const { data } = await admin
    .from("products")
    .select("*")
    .eq("site_id", site.id)
    .eq("slug", slug)
    .maybeSingle();

  return NextResponse.json({ ready: true, product: data });
}
