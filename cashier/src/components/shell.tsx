import Link from "next/link";

export function AdminShell({
  title,
  nav,
  children,
}: {
  title: string;
  nav: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f4f1ea] text-stone-900">
      <header className="border-b border-stone-300 bg-stone-900 text-stone-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs tracking-[0.2em] text-stone-400">CASHIER</p>
            <h1 className="text-xl font-semibold">{title}</h1>
          </div>
          <form action="/api/auth/logout" method="post">
            <button className="rounded border border-stone-500 px-3 py-1 text-sm">登出</button>
          </form>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[200px_1fr]">
        <nav className="flex flex-col gap-2">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded bg-white px-3 py-2 text-sm shadow-sm">
              {item.label}
            </Link>
          ))}
        </nav>
        <main className="rounded-xl bg-white p-5 shadow-sm">{children}</main>
      </div>
    </div>
  );
}

export function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-200 p-4">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}
