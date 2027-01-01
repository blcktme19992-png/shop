import { createAdminClient } from "@/lib/supabase-admin";
import type { Site } from "@/lib/types";

export default async function AdminSitesPage() {
  const admin = createAdminClient();
  const { data } = await admin.from("sites").select("*").order("code");
  const sites = (data || []) as Site[];

  return (
    <div>
      <h2 className="text-2xl font-semibold">加盟網站與費率</h2>
      <form action="/api/admin/sites" method="post" className="mt-4 grid gap-3 rounded border p-4 md:grid-cols-2">
        <input type="hidden" name="action" value="create" />
        <input name="code" placeholder="網站代碼，例如 D" className="rounded border px-3 py-2" required />
        <input name="name" placeholder="網站名稱" className="rounded border px-3 py-2" required />
        <input name="currency" placeholder="幣別" defaultValue="HKD" className="rounded border px-3 py-2" />
        <input name="fee_percent" placeholder="抽成 %" defaultValue="3" className="rounded border px-3 py-2" />
        <input name="fee_fixed" placeholder="固定手續費" defaultValue="0" className="rounded border px-3 py-2" />
        <button className="rounded bg-stone-900 px-4 py-2 text-white">新增網站</button>
      </form>

      <div className="mt-6 space-y-4">
        {sites.map((site) => (
          <form key={site.id} action="/api/admin/sites" method="post" className="rounded border p-4">
            <input type="hidden" name="action" value="update" />
            <input type="hidden" name="id" value={site.id} />
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                {site.code} · {site.name}
              </h3>
              <span className="text-sm text-stone-500">{site.kind === "shop" ? "A 站商店" : "加盟網站"}</span>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-4">
              <label className="text-sm">
                幣別
                <input name="currency" defaultValue={site.currency} className="mt-1 w-full rounded border px-3 py-2" />
              </label>
              <label className="text-sm">
                抽成 %
                <input name="fee_percent" defaultValue={site.fee_percent} className="mt-1 w-full rounded border px-3 py-2" />
              </label>
              <label className="text-sm">
                固定手續費
                <input name="fee_fixed" defaultValue={site.fee_fixed} className="mt-1 w-full rounded border px-3 py-2" />
              </label>
              <label className="text-sm">
                狀態
                <select name="status" defaultValue={site.status} className="mt-1 w-full rounded border px-3 py-2">
                  <option value="active">啟用</option>
                  <option value="disabled">停用</option>
                </select>
              </label>
            </div>
            <p className="mt-2 text-xs text-stone-500">API 金鑰前綴：{site.api_key_prefix || "尚未產生"}</p>
            <div className="mt-3 flex gap-2">
              <button className="rounded bg-stone-900 px-3 py-2 text-sm text-white">儲存</button>
              <button name="action" value="rotate_key" className="rounded border px-3 py-2 text-sm">
                重產 API 金鑰
              </button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}
