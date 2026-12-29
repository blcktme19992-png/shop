"use client";

import { useState } from "react";

export function CheckoutActions({ orderId }: { orderId: string }) {
  const [message, setMessage] = useState("");

  async function pay(result: "success" | "fail") {
    setMessage("處理中...");
    const res = await fetch("/api/checkout/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, result }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "付款失敗");
      return;
    }
    if (result === "success") {
      localStorage.removeItem("zk_cart_A");
    }
    window.location.href = data.redirect || "/";
  }

  return (
    <div className="mt-6 space-y-3">
      <button onClick={() => pay("success")} className="w-full rounded bg-stone-900 py-2 text-white">
        模擬付款成功
      </button>
      <button onClick={() => pay("fail")} className="w-full rounded border border-stone-400 py-2">
        模擬付款失敗
      </button>
      {message ? <p className="text-sm text-stone-600">{message}</p> : null}
    </div>
  );
}
