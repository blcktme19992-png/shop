import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { requireEnv } from "./load-env.mjs";

requireEnv();

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const jsonFiles = [
  path.join(root, "products.json"),
  path.join(root, "cashier/public/products.json"),
];

for (const file of jsonFiles) {
  if (!existsSync(file)) continue;
  const text = readFileSync(file, "utf8");
  const next = text.replaceAll('"currency": "USD"', '"currency": "HKD"');
  if (next !== text) writeFileSync(file, next);
  console.log("updated json", path.relative(root, file));
}

const updates = [
  ["platform_settings", { default_currency: "HKD" }, "id", 1],
  ["sites", { currency: "HKD" }],
  ["products", { currency: "HKD" }],
  ["orders", { currency: "HKD" }],
  ["payments", { currency: "HKD" }],
  ["ledger_entries", { currency: "HKD" }],
];

for (const [table, values, key, id] of updates) {
  let query = admin.from(table).update(values);
  query = key ? query.eq(key, id) : query.neq("currency", "HKD");
  if (table === "platform_settings") query = admin.from(table).update(values).eq("id", 1);
  const { error, count } = await query.select("*", { count: "exact", head: true });
  if (error) {
    console.error(table, error.message);
    process.exitCode = 1;
  } else {
    console.log("updated", table, count ?? "");
  }
}

const { data: sample } = await admin.from("products").select("slug, price, currency").eq("slug", "medium-lady-d-lite-bag").maybeSingle();
console.log("sample", sample);
