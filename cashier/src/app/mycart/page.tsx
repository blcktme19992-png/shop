"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShopChrome } from "@/components/shop-chrome";

type Product = {
  slug: string;
  name: string;
  price: number;
  currency: string;
  image_url?: string;
};

export default function MyCartPage() {
  const [items, setItems] = useState<{ slug: string; quantity: number; product?: Product }[]>([]);

  useEffect(() => {
    const raw = localStorage.getItem("zk_cart_A");
    const cart = raw ? JSON.parse(raw) : [];
    fetch("/api/storefront/catalog")
      .then((res) => res.json())
      .then((data) => {
        const map = new Map((data.products || []).map((product: Product) => [product.slug, product]));
        setItems(cart.map((item: { slug: string; quantity: number }) => ({ ...item, product: map.get(item.slug) })));
      });
  }, []);

  const total = items.reduce((sum, item) => sum + Number(item.product?.price || 0) * item.quantity, 0);

  return (
    <ShopChrome>
      <h1 className="text-3xl font-semibold">購物車</h1>
      <div className="mt-6 space-y-3">
        {items.length === 0 ? <p>購物車是空的。</p> : null}
        {items.map((item) => (
          <div key={item.slug} className="flex justify-between rounded-xl bg-white p-4">
            <span>
              {item.product?.name || item.slug} × {item.quantity}
            </span>
            <span>{((item.product?.price || 0) * item.quantity).toFixed(2)}</span>
          </div>
        ))}
      </div>
      {items.length ? (
        <div className="mt-6 flex items-center justify-between">
          <p className="text-xl font-semibold">合計 {total.toFixed(2)}</p>
          <Link href="/checkout/start" className="rounded bg-stone-900 px-4 py-2 text-white">
            前往收銀台結帳
          </Link>
        </div>
      ) : (
        <Link href="/" className="mt-6 inline-block underline">
          回商店
        </Link>
      )}
    </ShopChrome>
  );
}
