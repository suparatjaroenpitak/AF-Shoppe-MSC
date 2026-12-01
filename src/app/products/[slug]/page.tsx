import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Store, Clock, ShieldCheck, Star, Cpu, ChevronRight } from "lucide-react";
import { ProductRepository } from "@/repositories/product.repository";
import { formatThb } from "@/lib/serialize";
import { AFFILIATE_DISCLOSURE, PRICE_DISCLAIMER } from "@/config/constants";
import { BuyOnShopeeButton } from "@/components/product/buy-button";
import { PriceHistoryChart } from "@/components/product/price-history-chart";
import { Badge } from "@/components/ui/badge";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await ProductRepository.findBySlug(slug).catch(() => null);
  if (!product) return { title: "ไม่พบสินค้า" };
  return {
    title: product.name,
    description:
      product.shortDescription ||
      `เช็กราคาล่าสุดและสเปก ${product.name} ผ่าน Shopee Affiliate ที่ MSC Computer Store`,
    openGraph: {
      title: product.name,
      images: product.primaryImageUrl ? [product.primaryImageUrl] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await ProductRepository.findBySlug(slug).catch(() => null);
  if (!product) notFound();

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.primaryImageUrl || undefined,
    description: product.shortDescription || product.name,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    offers: product.price
      ? {
          "@type": "Offer",
          priceCurrency: "THB",
          price: product.price,
          availability: "https://schema.org/InStock",
          url: product.primaryAffiliateLink?.affiliateUrl || product.productUrl,
        }
      : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-blue-500">หน้าแรก</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/categories/${product.category.slug}`} className="hover:text-blue-500">
          {product.category.nameTh}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-slate-700 dark:text-slate-300">{product.name}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Image Box */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 flex items-center justify-center min-h-[340px]">
          {product.primaryImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.primaryImageUrl}
              alt={product.name}
              className="max-h-96 w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <Cpu className="h-20 w-20 text-blue-500/50" />
              <span className="text-sm">{product.category.nameTh}</span>
            </div>
          )}
        </div>

        {/* Info & CTA */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{product.category.nameTh}</Badge>
            {product.brand && <Badge variant="accent">{product.brand.name}</Badge>}
            {product.isDemo && <Badge variant="warning">Demo Seed Product</Badge>}
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold leading-snug">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Store className="h-4 w-4 text-blue-500" />
              ร้านค้า: <strong className="text-slate-800 dark:text-slate-200">{product.shop.name}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 text-amber-500" />
              {product.rating !== null ? `${product.rating.toFixed(1)} / 5.0` : "ไม่มีข้อมูลคะแนนรีวิว"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" />
              อัปเดตล่าสุด:{" "}
              {product.lastSyncedAt
                ? new Date(product.lastSyncedAt).toLocaleString("th-TH")
                : "ไม่มีข้อมูล"}
            </span>
          </div>

          {/* Price Card */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl md:text-4xl font-extrabold text-blue-600 dark:text-cyan-400">
                {formatThb(product.price)}
              </span>
              {product.originalPrice && product.price && product.originalPrice > product.price && (
                <span className="text-base text-slate-400 line-through">
                  {formatThb(product.originalPrice)}
                </span>
              )}
              {product.discountPercent && product.discountPercent > 0 && (
                <Badge variant="orange">ประหยัด {Math.round(product.discountPercent)}%</Badge>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <BuyOnShopeeButton
                productId={product.id}
                affiliateLink={product.primaryAffiliateLink}
                sourcePage={`product_detail_${product.slug}`}
                label="ซื้อผ่าน Shopee / ดูราคาล่าสุด"
                size="lg"
                className="flex-1 min-w-[220px]"
              />
              <Link
                href={`/compare?ids=${product.id}`}
                className="inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 px-5 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                เปรียบเทียบสินค้า
              </Link>
            </div>

            <div className="rounded-xl bg-blue-600/5 border border-blue-500/20 p-3 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-cyan-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                หมายเหตุราคาและ Affiliate Disclosure
              </p>
              <p>{PRICE_DISCLAIMER.th}</p>
              <p>{AFFILIATE_DISCLOSURE.th}</p>
            </div>
          </div>

          {product.shortDescription && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {product.shortDescription}
            </p>
          )}
        </div>
      </div>

      {/* Specifications & Price History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="surface-card rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold">รายละเอียดสเปกสินค้า</h2>
          {product.specifications.length > 0 ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {product.specifications.map((spec) => (
                <div key={spec.id} className="flex items-start justify-between gap-4 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">{spec.specLabel}</span>
                  <div className="text-right">
                    <span className="font-semibold">{spec.specValue}</span>
                    {spec.sourceNote && (
                      <span className="block text-[10px] text-slate-400">
                        แหล่งข้อมูล: {spec.sourceNote}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">ไม่มีข้อมูลสเปกเพิ่มเติมจาก API</p>
          )}
        </section>

        <section className="surface-card rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold">ประวัติราคา (Price History)</h2>
          <PriceHistoryChart data={product.priceHistories} />
        </section>
      </div>
    </div>
  );
}
