import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes } from "crypto";
import { writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { requireEnv } from "./load-env.mjs";

requireEnv();

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function hashApiKey(apiKey) {
  return createHash("sha256").update(apiKey).digest("hex");
}

function generateApiKey(siteCode) {
  const raw = `ck_${siteCode.toLowerCase()}_${randomBytes(18).toString("hex")}`;
  return { raw, hash: hashApiKey(raw), prefix: raw.slice(0, 12) };
}

function memberAuthEmail(siteCode, email) {
  return `${siteCode.toLowerCase()}_${email.trim().toLowerCase().replace("@", "_at_")}@members.cashier.local`;
}

async function upsertSite(site) {
  const { data: existing } = await admin.from("sites").select("*").eq("code", site.code).maybeSingle();
  if (existing) {
    if (existing.currency !== site.currency) {
      const { data: updated, error } = await admin
        .from("sites")
        .update({ currency: site.currency, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw error;
      return updated;
    }
    return existing;
  }
  const key = generateApiKey(site.code);
  const { data, error } = await admin
    .from("sites")
    .insert({ ...site, api_key_hash: key.hash, api_key_prefix: key.prefix })
    .select("*")
    .single();
  if (error) throw error;
  return { ...data, raw_key: key.raw };
}

async function ensureUser({ email, password, role, siteId, fullName, memberEmail }) {
  const { data: listed } = await admin.auth.admin.listUsers({ perPage: 1000 });
  let user = listed.users.find((item) => item.email === email);
  if (!user) {
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    user = created.data.user;
  }

  await admin.from("profiles").upsert({
    id: user.id,
    role,
    site_id: siteId,
    email: memberEmail || email,
    full_name: fullName,
  });

  if (role === "member") {
    await admin.from("members").upsert(
      {
        site_id: siteId,
        auth_user_id: user.id,
        email: memberEmail,
        full_name: fullName,
      },
      { onConflict: "site_id,email" },
    );
  }
}

const siteA = await upsertSite({
  code: "A",
  name: "Zulkania A 站",
  kind: "shop",
  currency: "HKD",
  fee_percent: 3,
  fee_fixed: 0,
  status: "active",
  success_url: "/cart/?paid=1",
  cancel_url: "/cart/",
});
const siteB = await upsertSite({
  code: "B",
  name: "B 站示範",
  kind: "franchise",
  currency: "HKD",
  fee_percent: 3,
  fee_fixed: 0,
  status: "active",
  success_url: "/demo/b?paid=1",
  cancel_url: "/demo/b",
});
const siteC = await upsertSite({
  code: "C",
  name: "C 站示範",
  kind: "franchise",
  currency: "HKD",
  fee_percent: 3,
  fee_fixed: 0,
  status: "active",
  success_url: "/demo/c?paid=1",
  cancel_url: "/demo/c",
});

await ensureUser({
  email: "admin@cashier.local",
  password: "Admin123!",
  role: "platform_admin",
  siteId: null,
  fullName: "平台管理員",
});
await ensureUser({
  email: "a-owner@cashier.local",
  password: "OwnerA123!",
  role: "merchant",
  siteId: siteA.id,
  fullName: "A 站老闆",
});
await ensureUser({
  email: "b-owner@cashier.local",
  password: "OwnerB123!",
  role: "merchant",
  siteId: siteB.id,
  fullName: "B 站老闆",
});
await ensureUser({
  email: "c-owner@cashier.local",
  password: "OwnerC123!",
  role: "merchant",
  siteId: siteC.id,
  fullName: "C 站老闆",
});
await ensureUser({
  email: memberAuthEmail("A", "buyer-a@cashier.local"),
  password: "BuyerA123!",
  role: "member",
  siteId: siteA.id,
  fullName: "A 站買家",
  memberEmail: "buyer-a@cashier.local",
});
await ensureUser({
  email: memberAuthEmail("B", "buyer-b@cashier.local"),
  password: "BuyerB123!",
  role: "member",
  siteId: siteB.id,
  fullName: "B 站買家",
  memberEmail: "buyer-b@cashier.local",
});
await ensureUser({
  email: memberAuthEmail("C", "buyer-c@cashier.local"),
  password: "BuyerC123!",
  role: "member",
  siteId: siteC.id,
  fullName: "C 站買家",
  memberEmail: "buyer-c@cashier.local",
});

const output = [
  "測試帳號",
  "平台管理員: admin@cashier.local / Admin123!",
  "A 站老闆: a-owner@cashier.local / OwnerA123!",
  "B 站老闆: b-owner@cashier.local / OwnerB123!",
  "C 站老闆: c-owner@cashier.local / OwnerC123!",
  "A 站會員: buyer-a@cashier.local / BuyerA123!",
  "B 站會員: buyer-b@cashier.local / BuyerB123!",
  "C 站會員: buyer-c@cashier.local / BuyerC123!",
  "",
  "若是第一次建立網站，API 金鑰如下（只顯示一次）：",
  siteA.raw_key ? `A: ${siteA.raw_key}` : "A: 已存在，未重產",
  siteB.raw_key ? `B: ${siteB.raw_key}` : "B: 已存在，未重產",
  siteC.raw_key ? `C: ${siteC.raw_key}` : "C: 已存在，未重產",
].join("\n");

const outFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../seed-output.txt");
writeFileSync(outFile, output);
console.log(output);
