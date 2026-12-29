import { isSupabaseConfigured } from "@/lib/env";

export default function SetupPage() {
  const ready = isSupabaseConfigured();

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold">Supabase 設定</h1>
      <p className="mt-3 text-stone-600">
        目前環境變數{ready ? "已填寫" : "仍是空白"}。請依下列步驟完成後，把 URL 與金鑰填進
        `cashier/.env.local`。
      </p>
      <ol className="mt-6 list-decimal space-y-3 pl-5 text-stone-700">
        <li>到 Supabase 建立新專案。</li>
        <li>打開 SQL Editor，貼上並執行 `cashier/supabase/schema.sql`。</li>
        <li>
          到 Project Settings → API，複製 Project URL、anon key、service_role key。
        </li>
        <li>填入 `.env.local` 後重新啟動 `npm run dev`。</li>
        <li>在 `cashier` 資料夾執行 `npm run seed` 建立測試帳號與 B/C 示範站。</li>
        <li>再執行 `npm run import-products` 匯入 A 站全部商品。</li>
      </ol>
    </main>
  );
}
