import Link from "next/link";

export function ShopChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f7f4ee] text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-semibold tracking-wide">
            Zulkania
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/">商店</Link>
            <Link href="/mycart">購物車</Link>
            <Link href="/account/login?site=A&next=/checkout/start">會員登入</Link>
            <Link href="/login">後台</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
