export const ORDER_STATUSES = ["paying", "paid", "shipping", "shipped"] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAID_STATUSES = ["paid", "shipping", "shipped"] as const;

export function normalizeOrderStatus(status: string | null | undefined): OrderStatus {
  if (status === "paid" || status === "shipping" || status === "shipped") return status;
  return "paying";
}

export function orderStatusLabel(status: string | null | undefined) {
  const labels: Record<OrderStatus, string> = {
    paying: "付款中",
    paid: "已付款",
    shipping: "發貨中",
    shipped: "已發貨",
  };
  return labels[normalizeOrderStatus(status)];
}

export function isPaidStatus(status: string | null | undefined) {
  return PAID_STATUSES.includes(normalizeOrderStatus(status) as (typeof PAID_STATUSES)[number]);
}

export function canPayStatus(status: string | null | undefined) {
  return normalizeOrderStatus(status) === "paying";
}
