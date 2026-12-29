import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";

export default async function MerchantMembersPage() {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data: members } = await admin.from("members").select("*").eq("site_id", profile.site_id);

  return (
    <div>
      <h2 className="text-2xl font-semibold">本站會員</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {(members || []).map((member) => (
          <li key={member.id} className="rounded border px-3 py-2">
            {member.email} · {member.full_name || "未填姓名"}
          </li>
        ))}
      </ul>
    </div>
  );
}
