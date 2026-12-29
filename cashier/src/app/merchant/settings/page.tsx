import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import type { Site } from "@/lib/types";

export default async function MerchantSettingsPage() {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data } = await admin.from("sites").select("*").eq("id", profile.site_id).maybeSingle();
  const site = data as Site | null;

  return (
    <div>
      <h2 className="text-2xl font-semibold">通知設定</h2>
      <p className="mt-2 text-sm text-stone-500">訂單成立後會寄到這個信箱。空白時只通知買家。</p>
      <form action="/api/merchant/settings" method="post" className="mt-4 max-w-md space-y-3">
        <label className="block text-sm">
          店家通知 Email
          <input
            name="notify_email"
            type="email"
            defaultValue={site?.notify_email || ""}
            className="mt-1 w-full rounded border px-3 py-2"
            placeholder="shop@example.com"
          />
        </label>
        <button className="rounded bg-stone-900 px-3 py-2 text-sm text-white">儲存</button>
      </form>
    </div>
  );
}
