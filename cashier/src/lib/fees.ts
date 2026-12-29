import { createAdminClient } from "./supabase-admin";
import { calcFees } from "./money";
import type { Site } from "./types";

export async function snapshotFees(site: Site, subtotal: number) {
  return {
    fee_percent: Number(site.fee_percent),
    fee_fixed: Number(site.fee_fixed),
    ...calcFees(subtotal, Number(site.fee_percent), Number(site.fee_fixed)),
  };
}

export async function writePaidLedger(orderId: string, siteId: string, currency: string, subtotal: number, platformFee: number, merchantAmount: number) {
  const admin = createAdminClient();
  await admin.from("ledger_entries").insert([
    { order_id: orderId, site_id: siteId, entry_type: "sale", amount: subtotal, currency },
    { order_id: orderId, site_id: siteId, entry_type: "platform_fee", amount: platformFee, currency },
    { order_id: orderId, site_id: siteId, entry_type: "merchant_payable", amount: merchantAmount, currency },
  ]);
}
