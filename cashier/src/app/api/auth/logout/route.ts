import { createServerSupabase } from "@/lib/supabase-server";
import { isSupabaseConfigured } from "@/lib/env";
import { redirectTo } from "@/lib/redirect";

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  const next = new URL(request.url).searchParams.get("next");
  return redirectTo(request, next || "/");
}
