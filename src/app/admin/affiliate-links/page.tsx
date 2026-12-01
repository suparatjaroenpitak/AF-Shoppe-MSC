"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link2, Copy, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMscStore } from "@/hooks/use-store";

export default function AdminAffiliateLinksPage() {
  const pushToast = useMscStore((s) => s.pushToast);
  const [originUrl, setOriginUrl] = useState("");
  const [manualAffiliateUrl, setManualAffiliateUrl] = useState("");
  const [subIdsRaw, setSubIdsRaw] = useState("mscwebsite, homepage");
  const [generated, setGenerated] = useState<{
    affiliateUrl: string;
    qrCodeDataUrl: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const { data, refetch } = useQuery<{
    links: Array<{
      id: string;
      originUrl: string;
      affiliateUrl: string;
      status: string;
      source: string;
      subIds: string[];
      _count: { clicks: number };
    }>;
  }>({
    queryKey: ["admin-affiliate-links"],
    queryFn: async () => {
      const res = await fetch("/api/affiliate/links");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const subIds = subIdsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/affiliate/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originUrl,
          manualAffiliateUrl: manualAffiliateUrl || undefined,
          subIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate link");
      setGenerated({
        affiliateUrl: json.link.affiliateUrl,
        qrCodeDataUrl: json.qrCodeDataUrl,
      });
      pushToast("สร้างและบันทึกลิงก์ Affiliate สำเร็จ", "success");
      refetch();
    } catch (err) {
      pushToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Affiliate Link Generator</h1>
        <p className="text-xs text-slate-500">
          สร้างลิงก์ผ่าน Shopee `generateShortLink` API หรือลงทะเบียนลิงก์จริงจาก Shopee Affiliate Dashboard พร้อม Sub ID (สูงสุด 5 ค่า) และ QR Code
        </p>
      </div>

      <form onSubmit={handleGenerate} className="surface-card rounded-2xl p-6 space-y-4 text-xs">
        <div className="space-y-1">
          <label className="font-semibold">Shopee Origin URL *</label>
          <input
            required
            type="url"
            value={originUrl}
            onChange={(e) => setOriginUrl(e.target.value)}
            placeholder="https://shopee.co.th/product/123456/789012"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
          />
        </div>

        <div className="space-y-1">
          <label className="font-semibold">
            Manual Affiliate URL (วางลิงก์จาก Shopee Dashboard หากยังไม่ได้เปิด API)
          </label>
          <input
            type="url"
            value={manualAffiliateUrl}
            onChange={(e) => setManualAffiliateUrl(e.target.value)}
            placeholder="https://s.shopee.co.th/..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
          />
        </div>

        <div className="space-y-1">
          <label className="font-semibold">Sub IDs (คั่นด้วยจุลภาค สูงสุด 5 ค่า เช่น mscwebsite, laptop, gpu)</label>
          <input
            value={subIdsRaw}
            onChange={(e) => setSubIdsRaw(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
          />
        </div>

        <Button type="submit" disabled={loading}>
          <Link2 className="h-4 w-4" />
          {loading ? "กำลังสร้างลิงก์..." : "สร้าง & บันทึก Affiliate Link"}
        </Button>

        {generated && (
          <div className="mt-4 flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={generated.qrCodeDataUrl} alt="Affiliate QR Code" className="h-28 w-28 rounded-lg bg-white p-1" />
            <div className="space-y-2 flex-1 min-w-0">
              <p className="font-bold flex items-center gap-1.5 text-cyan-500">
                <QrCode className="h-4 w-4" /> ลิงก์ Affiliate พร้อมใช้งาน
              </p>
              <p className="break-all font-mono text-xs">{generated.affiliateUrl}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(generated.affiliateUrl);
                  pushToast("คัดลอกลิงก์แล้ว", "success");
                }}
              >
                <Copy className="h-3.5 w-3.5" /> คัดลอกลิงก์
              </Button>
            </div>
          </div>
        )}
      </form>

      <div className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold">รายการ Affiliate Links ล่าสุด</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3">Affiliate URL</th>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {(data?.links ?? []).map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 max-w-xs truncate font-mono">{l.affiliateUrl}</td>
                  <td className="py-2.5 pr-3">{l.source}</td>
                  <td className="py-2.5 pr-3">
                    <Badge variant={l.status === "ACTIVE" ? "success" : "warning"}>{l.status}</Badge>
                  </td>
                  <td className="py-2.5 font-bold">{l._count.clicks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
