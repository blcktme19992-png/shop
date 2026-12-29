import { createHash, randomBytes } from "crypto";

export function hashApiKey(apiKey: string) {
  return createHash("sha256").update(apiKey).digest("hex");
}

export function generateApiKey(siteCode: string) {
  const raw = `ck_${siteCode.toLowerCase()}_${randomBytes(18).toString("hex")}`;
  return {
    raw,
    hash: hashApiKey(raw),
    prefix: raw.slice(0, 12),
  };
}

export function memberAuthEmail(siteCode: string, email: string) {
  const normalized = email.trim().toLowerCase();
  const safe = normalized.replace("@", "_at_");
  return `${siteCode.toLowerCase()}_${safe}@members.cashier.local`;
}
