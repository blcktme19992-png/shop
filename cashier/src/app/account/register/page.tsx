import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "next/navigation";

export default async function MemberRegisterPage({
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
      <h1 className="text-3xl font-semibold">會員註冊</h1>
      <form action="/api/auth/register" method="post" className="mt-6 space-y-4 rounded-xl bg-white p-5 shadow-sm">
        <input type="hidden" name="site" value={site} />
        <input type="hidden" name="next" value={next} />
        <label className="block text-sm">
          姓名
          <input name="full_name" className="mt-1 w-full rounded border px-3 py-2" />
        </label>
        <label className="block text-sm">
          Email
          <input name="email" type="email" required className="mt-1 w-full rounded border px-3 py-2" />
        </label>
        <label className="block text-sm">
          密碼
          <input name="password" type="password" required minLength={6} className="mt-1 w-full rounded border px-3 py-2" />
        </label>
        <button className="w-full rounded bg-stone-900 py-2 text-white">註冊並登入</button>
      </form>
    </main>
  );
}
