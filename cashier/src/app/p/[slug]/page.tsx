import { notFound } from "next/navigation";
import { ShopChrome } from "@/components/shop-chrome";
import { AddToCartButton } from "@/components/add-to-cart";
import { createAdminClient } from "@/lib/supabase-admin";
import { getSiteByCode } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import { productImage } from "@/lib/product-image";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!isSupabaseConfigured()) notFound();
  const { slug } = await params;
  const site = await getSiteByCode("A");
  const admin = createAdminClient();
  const { data } = await admin
    .from("products")
    .select("*")
    .eq("site_id", site?.id || "")
    .eq("slug", decodeURIComponent(slug))
    .maybeSingle();
  const product = data as Product | null;
  if (!product) notFound();

  return (
    <ShopChrome>
      <div className="grid gap-8 md:grid-cols-2">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={productImage(product.image_url)} alt={product.name} className="w-full rounded-xl object-cover" />
        ) : null}
        <div>
          <h1 className="text-3xl font-semibold">{product.name}</h1>
          <p className="mt-3 text-2xl">{formatMoney(Number(product.price), product.currency)}</p>
          <p className="mt-3 text-sm text-stone-500">{product.sku}</p>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-stone-700">{product.description}</p>
          <div className="mt-6">
            {product.published ? <AddToCartButton product={{ slug: product.slug }} /> : <p>已下架</p>}
          </div>
        </div>
      </div>
    </ShopChrome>
  );
}
