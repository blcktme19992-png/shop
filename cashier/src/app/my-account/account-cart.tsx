"use client";

import { useEffect, useState } from "react";

type CartItem = { slug: string; quantity: number };
type Product = { slug: string; name: string; price: number; currency: string; published: boolean };

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-HK", { style: "currency", currency: currency || "HKD" }).format(amount);
  } catch {
    return `HKD ${amount.toFixed(2)}`;
  }
}

export function AccountCart() {
  const [rows, setRows] = useState<{ name: string; quantity: number; line: number; currency: string }[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      let cart: CartItem[] = [];
      try {
        cart = JSON.parse(localStorage.getItem("zk_cart_A") || "[]");
      } catch {
        cart = [];
      }
      const catalog = await fetch("/api/storefront/catalog")
        .then((res) => res.json())
        .catch(() => ({ products: [] }));
      const map = new Map<string, Product>(
        (catalog.products || []).map((product: Product) => [product.slug, product] as [string, Product]),
      );
      const next = cart
        .map((item) => {
          const product = map.get(item.slug);
          if (!product || !product.published) return null;
          return {
            name: product.name,
            quantity: item.quantity,
            line: Number(product.price) * Number(item.quantity),
            currency: product.currency || "HKD",
          };
        })
        .filter(Boolean) as { name: string; quantity: number; line: number; currency: string }[];
      if (!cancelled) {
        setRows(next);
        setReady(true);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) return <p className="text-sm text-stone-500">載入購物車中...</p>;
  if (!rows.length) {
    return (
      <p className="text-sm text-stone-600">
        購物車是空的。 <a href="/shop/">繼續購物</a>
      </p>
    );
  }

  const total = rows.reduce((sum, row) => sum + row.line, 0);
  return (
    <div>
      <ul className="space-y-2 text-sm">
        {rows.map((row) => (
          <li key={row.name} className="flex justify-between gap-3 border-b py-2">
            <span>
              {row.name} × {row.quantity}
            </span>
            <span>{money(row.line, row.currency)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 font-medium">合計 {money(total, rows[0]?.currency || "HKD")}</p>
      <div className="mt-3 flex gap-3 text-sm">
        <a className="underline" href="/cart/">
          查看購物車
        </a>
        <a className="underline" href="/checkout/">
          前往結帳
        </a>
      </div>
    </div>
  );
}
