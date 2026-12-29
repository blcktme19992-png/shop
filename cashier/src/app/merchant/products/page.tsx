import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase-admin";
import type { Product, Site } from "@/lib/types";

export default async function MerchantProductsPage() {
  const profile = await requireProfile(["merchant"]);
  const admin = createAdminClient();
  const { data: siteData } = await admin.from("sites").select("*").eq("id", profile.site_id).maybeSingle();
  const site = siteData as Site;
  if (site.kind !== "shop") {
    return <p>此網站沒有商品後台。</p>;
  }

  const { data } = await admin.from("products").select("*").eq("site_id", site.id).order("name").limit(200);
  const products = (data || []) as Product[];

  return (
    <div>
      <h2 className="text-2xl font-semibold">商品管理</h2>
      <p className="mt-2 text-sm text-stone-500">先顯示前 200 筆。可改價格、上下架與庫存。</p>
      <div className="mt-4 space-y-3">
        {products.map((product) => (
          <form key={product.id} action="/api/merchant/products" method="post" className="rounded border p-3">
            <input type="hidden" name="id" value={product.id} />
            <p className="font-medium">{product.name}</p>
            <p className="text-xs text-stone-500">{product.slug}</p>
            <div className="mt-2 grid gap-2 md:grid-cols-4">
              <input name="price" defaultValue={product.price} className="rounded border px-2 py-1" />
              <select name="published" defaultValue={product.published ? "1" : "0"} className="rounded border px-2 py-1">
                <option value="1">上架</option>
                <option value="0">下架</option>
              </select>
              <select name="stock_unlimited" defaultValue={product.stock_unlimited ? "1" : "0"} className="rounded border px-2 py-1">
                <option value="1">不限量</option>
                <option value="0">有限庫存</option>
              </select>
              <input name="stock_qty" defaultValue={product.stock_qty} className="rounded border px-2 py-1" />
            </div>
            <button className="mt-2 rounded bg-stone-900 px-3 py-1 text-sm text-white">儲存</button>
          </form>
        ))}
      </div>
    </div>
  );
}
