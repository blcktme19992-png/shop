"use client";

type CartProduct = { slug: string };

export function AddToCartButton({ product, quantity = 1 }: { product: CartProduct; quantity?: number }) {
  function add() {
    const raw = localStorage.getItem("zk_cart_A");
    const cart = raw ? JSON.parse(raw) : [];
    const existing = cart.find((item: { slug: string }) => item.slug === product.slug);
    if (existing) existing.quantity += quantity;
    else cart.push({ slug: product.slug, quantity });
    localStorage.setItem("zk_cart_A", JSON.stringify(cart));
    window.location.href = "/mycart";
  }

  return (
    <button onClick={add} className="rounded bg-stone-900 px-4 py-2 text-white">
      加入購物車
    </button>
  );
}
