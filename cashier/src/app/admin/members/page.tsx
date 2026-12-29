import { createAdminClient } from "@/lib/supabase-admin";

export default async function AdminMembersPage() {
  const admin = createAdminClient();
  const { data: members } = await admin.from("members").select("*, sites(code, name)").order("created_at", { ascending: false });

  return (
    <div>
      <h2 className="text-2xl font-semibold">全部會員</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {(members || []).map((member) => (
          <li key={member.id} className="rounded border px-3 py-2">
            {member.sites?.code} · {member.email} · {member.full_name || "未填姓名"}
          </li>
        ))}
      </ul>
    </div>
  );
}
