import { AdminShell } from "@/components/shell";
import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import type { Site } from "@/lib/types";

export default async function MerchantLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data } = await admin.from("sites").select("*").eq("id", profile.site_id).maybeSingle();
  const site = data as Site | null;

  const nav = [
    { href: "/merchant", label: "總覽" },
    { href: "/merchant/orders", label: "訂單" },
    { href: "/merchant/members", label: "會員" },
    { href: "/merchant/ledger", label: "帳務" },
    { href: "/merchant/settings", label: "通知" },
  ];

  if (site?.kind === "shop") {
    nav.splice(1, 0, { href: "/merchant/products", label: "商品" });
  }

  return (
    <AdminShell title={`${site?.name || "加盟網站"}後台`} nav={nav}>
      {children}
    </AdminShell>
  );
}
