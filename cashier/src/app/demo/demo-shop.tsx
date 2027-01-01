"use client";

export function DemoShop({
  site,
  name,
  itemName,
  price,
}: {
  site: string;
  name: string;
  itemName: string;
  price: number;
}) {
  async function checkout() {
    const res = await fetch("/api/demo/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site,
        items: [{ name: itemName, quantity: 1, unit_price: price, sku: `${site}-DEMO` }],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "無法建立結帳");
      return;
    }
    window.location.href = data.checkout_url;
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <h1 className="text-3xl font-semibold">{name}</h1>
      <p className="mt-3 text-stone-600">這是加盟網站示範頁，結帳會進入同一個收銀台，但帳務分開計算。</p>
      <div className="mt-6 rounded-xl bg-white p-5 shadow-sm">
        <p className="font-medium">{itemName}</p>
        <p className="mt-1">HKD {price.toFixed(2)}</p>
        <button onClick={checkout} className="mt-4 rounded bg-stone-900 px-4 py-2 text-white">
          前往收銀台
        </button>
      </div>
      <a className="mt-4 inline-block text-sm underline" href={`/account/login?site=${site}&next=/demo/${site.toLowerCase()}`}>
        先登入 {site} 站會員
      </a>
    </main>
  );
}
