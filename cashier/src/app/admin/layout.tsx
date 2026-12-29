import { AdminShell } from "@/components/shell";
import { requireProfile } from "@/lib/auth";

const nav = [
  { href: "/admin", label: "總覽" },
  { href: "/admin/sites", label: "加盟網站" },
  { href: "/admin/orders", label: "訂單" },
  { href: "/admin/members", label: "會員" },
  { href: "/admin/ledger", label: "帳務" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireProfile(["platform_admin"]);
  return (
    <AdminShell title="平台後台" nav={nav}>
      {children}
    </AdminShell>
  );
}
