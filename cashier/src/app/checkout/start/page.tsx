"use client";

import { useEffect, useState } from "react";

export default function CheckoutStartPage() {
  const [message, setMessage] = useState("正在建立收銀台訂單...");

  useEffect(() => {
    const raw = localStorage.getItem("zk_cart_A");
    const items = raw ? JSON.parse(raw) : [];

    fetch("/api/checkout/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.status === 401) {
          window.location.href = "/my-account/?next=/stripe-checkout/";
          return;
        }
        if (!res.ok) {
          setMessage(data.error || "無法結帳");
          return;
        }
        window.location.href = "/stripe-checkout/?order=" + data.orderId;
      })
      .catch(() => setMessage("結帳失敗，請稍後再試"));
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center px-6">
      <p>{message}</p>
    </main>
  );
}
