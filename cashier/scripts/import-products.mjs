import { createClient } from "@supabase/supabase-js";
import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { requireEnv } from "./load-env.mjs";

requireEnv();

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const piecesDir = path.join(siteRoot, "pieces");

function parseProduct(html, slug) {
  const marker = 'application/ld+json">';
  const start = html.indexOf(marker);
  if (start === -1) return null;
  const jsonStart = start + marker.length;
  const jsonEnd = html.indexOf("</script>", jsonStart);
  try {
    const json = JSON.parse(html.slice(jsonStart, jsonEnd));
    const product = (json["@graph"] || []).find((item) => item["@type"] === "Product");
    if (!product) return null;
    const offer = Array.isArray(product.offers) ? product.offers[0] : product.offers;
    const image = Array.isArray(product.image) ? product.image[0] : product.image;
    let imageUrl = image || "";
    imageUrl = imageUrl.replace("https://zulkania.com/", "/");
    return {
      slug,
      sku: product.sku || null,
      name: product.name || slug,
      description: product.description || null,
      price: Math.round((Number(offer?.price || offer?.priceSpecification?.price || 0) * 7.84 + Number.EPSILON) * 100) / 100,
      currency: "HKD",
      image_url: imageUrl,
      source_path: `/pieces/${slug}/`,
    };
  } catch {
    return null;
  }
}

const { data: site, error: siteError } = await admin.from("sites").select("*").eq("code", "A").maybeSingle();
if (siteError || !site) {
  throw new Error("找不到 A 站，請先執行 npm run seed");
}

const folders = readdirSync(piecesDir).filter((name) => statSync(path.join(piecesDir, name)).isDirectory());
let imported = 0;

for (const slug of folders) {
  const file = path.join(piecesDir, slug, "index.html");
  try {
    const html = readFileSync(file, "utf8");
    const product = parseProduct(html, slug);
    if (!product) continue;
    const { error } = await admin.from("products").upsert(
      {
        site_id: site.id,
        ...product,
        stock_unlimited: true,
        stock_qty: 0,
        published: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "site_id,slug" },
    );
    if (error) {
      console.error(slug, error.message);
      continue;
    }
    imported += 1;
  } catch (error) {
    console.error(slug, error.message);
  }
}

console.log(`已匯入 ${imported} 筆 A 站商品`);
