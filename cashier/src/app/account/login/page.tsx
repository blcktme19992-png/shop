import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "next/navigation";

export default async function MemberLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; next?: string }>;
}) {
  if (!isSupabaseConfigured()) redirect("/setup");
  const params = await searchParams;
  const site = (params.site || "A").toUpperCase();
  const next = params.next || "/checkout/start";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-3xl font-semibold">會員登入</h1>
      <p className="mt-2 text-sm text-stone-600">付款前必須登入 {site} 站會員。各站帳號分開。</p>
      <form action="/api/auth/login" method="post" className="mt-6 space-y-4 rounded-xl bg-white p-5 shadow-sm">
        <input type="hidden" name="mode" value="member" />
        <input type="hidden" name="site" value={site} />
        <input type="hidden" name="next" value={next} />
        <label className="block text-sm">
          Email
          <input name="email" type="email" required className="mt-1 w-full rounded border px-3 py-2" />
        </label>
        <label className="block text-sm">
          密碼
          <input name="password" type="password" required className="mt-1 w-full rounded border px-3 py-2" />
        </label>
        <button className="w-full rounded bg-stone-900 py-2 text-white">登入</button>
      </form>
      <a className="mt-4 text-sm underline" href={`/account/register?site=${site}&next=${encodeURIComponent(next)}`}>
        還沒有帳號？註冊
      </a>
    </main>
  );
}
