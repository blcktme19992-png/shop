import { isSupabaseConfigured } from "@/lib/env";
import { redirect } from "next/navigation";

export default function LoginPage() {
  if (!isSupabaseConfigured()) redirect("/setup");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-3xl font-semibold">後台登入</h1>
      <p className="mt-2 text-sm text-stone-600">平台管理員與加盟網站老闆從這裡登入。</p>
      <form action="/api/auth/login" method="post" className="mt-6 space-y-4 rounded-xl bg-white p-5 shadow-sm">
        <input type="hidden" name="mode" value="staff" />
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
    </main>
  );
}
