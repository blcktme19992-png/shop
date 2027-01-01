import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { requireEnv } from "./load-env.mjs";

requireEnv();

const RATE = 7.84;
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function toHkd(value) {
  return Math.round((Number(value) * RATE + Number.EPSILON) * 100) / 100;
}

function convertJsonPrices(file) {
  if (!existsSync(file)) return;
  const rows = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(rows)) return;
  const already = rows[0] && Number(rows[0].price) > 1000;
  if (already) {
    console.log("json already converted", file);
    return;
  }
  for (const row of rows) {
    for (const key of ["price", "sale_price", "regular_price"]) {
      if (row[key] !== undefined && row[key] !== null && row[key] !== "") {
        row[key] = toHkd(row[key]).toFixed(2);
      }
    }
    row.currency = "HKD";
  }
  writeFileSync(file, JSON.stringify(rows, null, 2));
  console.log("converted json", file, rows.length);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
convertJsonPrices(path.join(root, "products.json"));
convertJsonPrices(path.join(root, "cashier/public/products.json"));

const { data: sample } = await admin
  .from("products")
  .select("slug, price, currency")
  .eq("slug", "medium-lady-d-lite-bag")
  .maybeSingle();

if (!sample) throw new Error("找不到樣本商品");
if (Number(sample.price) > 1000) {
  console.log("db already converted", sample);
  process.exit(0);
}

const products = [];
for (let from = 0; from < 5000; from += 1000) {
  const { data, error } = await admin.from("products").select("id, price").range(from, from + 999);
  if (error) throw error;
  products.push(...(data || []));
  if (!data || data.length < 1000) break;
}

let updated = 0;
for (let i = 0; i < products.length; i += 20) {
  const chunk = products.slice(i, i + 20);
  await Promise.all(
    chunk.map(async (product) => {
      const { error } = await admin
        .from("products")
        .update({ price: toHkd(product.price), currency: "HKD", updated_at: new Date().toISOString() })
        .eq("id", product.id);
      if (error) throw error;
      updated += 1;
    }),
  );
}

const { data: after } = await admin
  .from("products")
  .select("slug, price, currency")
  .eq("slug", "medium-lady-d-lite-bag")
  .maybeSingle();

console.log("converted products", updated);
console.log("sample", after);
