export function toMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calcFees(subtotal: number, feePercent: number, feeFixed: number) {
  const platformFee = toMoney(subtotal * (feePercent / 100) + feeFixed);
  const merchantAmount = toMoney(Math.max(subtotal - platformFee, 0));
  return { platformFee, merchantAmount };
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("zh-Hant", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function makeOrderNo() {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `CS${stamp}${rand}`;
}
