"use client";

import React, { useState } from "react";
import { Upload, FileSpreadsheet, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMscStore } from "@/hooks/use-store";

export default function AdminImportPage() {
  const pushToast = useMscStore((s) => s.pushToast);

  const [name, setName] = useState("");
  const [categorySlug, setCategorySlug] = useState("gpu");
  const [brandName, setBrandName] = useState("");
  const [shopName, setShopName] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [primaryImageUrl, setPrimaryImageUrl] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [affiliateUrl, setAffiliateUrl] = useState("");
  const [commissionRate, setCommissionRate] = useState("");
  const [pcPartSlot, setPcPartSlot] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [bulkReport, setBulkReport] = useState<{
    total: number;
    created: number;
    updated: number;
    failed: number;
  } | null>(null);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          categorySlug,
          brandName: brandName || undefined,
          shopName: shopName || "Shopee Partner Shop",
          price: price ? Number(price) : null,
          originalPrice: originalPrice ? Number(originalPrice) : null,
          primaryImageUrl: primaryImageUrl || "",
          productUrl,
          affiliateUrl,
          commissionRate: commissionRate ? Number(commissionRate) / 100 : null,
          pcPartSlot: pcPartSlot || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      pushToast(`นำเข้าสินค้าสำเร็จ (${data.status}): ${data.slug}`, "success");
      setName("");
      setProductUrl("");
      setAffiliateUrl("");
    } catch (err) {
      pushToast((err as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkFile) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("file", bulkFile);
      const res = await fetch("/api/admin/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk upload failed");
      setBulkReport(data);
      pushToast(`นำเข้าไฟล์สำเร็จ: สร้างใหม่ ${data.created}, อัปเดต ${data.updated}`, "success");
    } catch (err) {
      pushToast((err as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Manual & Bulk Product Import</h1>
        <p className="text-xs text-slate-500">
          รองรับการใช้งานจริงแม้ยังไม่มี Shopee API Key โดยใช้ Affiliate URL จริงจาก Shopee Affiliate Dashboard
        </p>
      </div>

      {/* Single Manual Import */}
      <form onSubmit={handleManualSubmit} className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-blue-500" />
          เพิ่มสินค้าทีละรายการ (Manual Affiliate Import)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2 space-y-1">
            <label className="font-semibold">ชื่อสินค้า *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ASUS Dual GeForce RTX 4060 OC 8GB"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">หมวดหมู่ (Category Slug) *</label>
            <input
              required
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              placeholder="cpu, gpu, notebook, gaming-notebook, monitor..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">ยี่ห้อ (Brand)</label>
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="ASUS, MSI, AMD, Intel..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">ราคาปัจจุบัน (บาท)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="10900"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">ราคาก่อนลด (บาท)</label>
            <input
              type="number"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="11900"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">Shopee Product URL *</label>
            <input
              required
              type="url"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://shopee.co.th/product/12345/67890"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">Shopee Affiliate URL (จาก Shopee Dashboard)</label>
            <input
              type="url"
              value={affiliateUrl}
              onChange={(e) => setAffiliateUrl(e.target.value)}
              placeholder="https://s.shopee.co.th/xxxxx"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">ชื่อร้านค้าบน Shopee</label>
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="JIB Official Store"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">URL รูปภาพสินค้า</label>
            <input
              type="url"
              value={primaryImageUrl}
              onChange={(e) => setPrimaryImageUrl(e.target.value)}
              placeholder="https://down-th.img.susercontent.com/..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">อัตราค่าคอมมิชชัน (% หากทราบ)</label>
            <input
              type="number"
              step="0.01"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              placeholder="3.5"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">PC Builder Slot (ถ้ามี)</label>
            <select
              value={pcPartSlot}
              onChange={(e) => setPcPartSlot(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
            >
              <option value="">ไม่ระบุ</option>
              <option value="CPU">CPU</option>
              <option value="MOTHERBOARD">MOTHERBOARD</option>
              <option value="GPU">GPU</option>
              <option value="RAM">RAM</option>
              <option value="SSD">SSD</option>
              <option value="HDD">HDD</option>
              <option value="PSU">PSU</option>
              <option value="CASE">CASE</option>
              <option value="CPU_COOLER">CPU_COOLER</option>
              <option value="MONITOR">MONITOR</option>
              <option value="KEYBOARD">KEYBOARD</option>
              <option value="MOUSE">MOUSE</option>
            </select>
          </div>
        </div>

        <Button type="submit" disabled={submitting}>
          <Upload className="h-4 w-4" />
          {submitting ? "กำลังบันทึก..." : "บันทึกสินค้าลงฐานข้อมูล"}
        </Button>
      </form>

      {/* Bulk CSV / Excel Upload */}
      <form onSubmit={handleBulkUpload} className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
          นำเข้าสินค้าจำนวนมากด้วย CSV / Excel (.csv, .xlsx)
        </h2>
        <p className="text-xs text-slate-500">
          คอลัมน์ที่รองรับ: <code>name, categorySlug, brandName, shopName, price, originalPrice, productUrl, affiliateUrl, primaryImageUrl, commissionRate</code>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setBulkFile(e.target.files?.[0] ?? null)}
            className="text-xs"
          />
          <Button type="submit" variant="accent" disabled={!bulkFile || submitting}>
            อัปโหลดและนำเข้า
          </Button>
        </div>

        {bulkReport && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-xs">
            ทั้งหมด {bulkReport.total} แถว • สร้างใหม่ {bulkReport.created} • อัปเดต {bulkReport.updated} • ล้มเหลว {bulkReport.failed}
          </div>
        )}
      </form>
    </div>
  );
}
