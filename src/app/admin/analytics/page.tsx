"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatThb } from "@/lib/serialize";
import { useMscStore } from "@/hooks/use-store";

export default function AdminAnalyticsPage() {
  const pushToast = useMscStore((s) => s.pushToast);
  const [jsonInput, setJsonInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, refetch } = useQuery<{
    conversions: Array<{
      id: string;
      externalConversionId: string;
      externalOrderId: string;
      orderAmount: number;
      estimatedCommission: number;
      status: string;
      purchasedAt: string;
    }>;
  }>({
    queryKey: ["admin-conversions"],
    queryFn: async () => {
      const res = await fetch("/api/admin/conversions");
      return res.json();
    },
  });

  const handleImportConversions = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsed = JSON.parse(jsonInput);
      const res = await fetch("/api/admin/conversions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: Array.isArray(parsed) ? parsed : [parsed] }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Import failed");
      pushToast(`นำเข้ารายงาน Conversion สำเร็จ ${json.imported} รายการ (Deduplicated)`, "success");
      setJsonInput("");
      refetch();
    } catch (err) {
      pushToast((err as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Conversion & Commission Reports</h1>
          <p className="text-xs text-slate-500">
            บันทึกและป้องกันข้อมูล Conversion ซ้ำด้วย External Conversion ID อ้างอิงรายงานจริงจาก Shopee เท่านั้น
          </p>
        </div>
        <a href="/api/admin/analytics?format=csv&days=30">
          <Button variant="outline" size="sm">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </a>
      </div>

      <form onSubmit={handleImportConversions} className="surface-card rounded-2xl p-6 space-y-3 text-xs">
        <h2 className="text-sm font-bold">นำเข้ารายงาน Conversion จาก Shopee (JSON)</h2>
        <textarea
          rows={4}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder='[{"externalConversionId":"CONV_001","externalOrderId":"ORD_001","orderAmount":10900,"estimatedCommission":327,"status":"APPROVED","purchasedAt":"2026-12-01T10:00:00Z"}]'
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-3 font-mono text-xs"
        />
        <Button type="submit" size="sm" disabled={submitting || !jsonInput.trim()}>
          <Upload className="h-3.5 w-3.5" /> นำเข้า Conversion Report
        </Button>
      </form>

      <div className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold">รายการ Conversions ล่าสุด</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3">Conversion ID</th>
                <th className="py-2 pr-3">Order ID</th>
                <th className="py-2 pr-3">ยอดสั่งซื้อ</th>
                <th className="py-2 pr-3">ค่าคอมมิชชัน</th>
                <th className="py-2 pr-3">สถานะ</th>
                <th className="py-2">วันที่ซื้อ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {(data?.conversions ?? []).map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-3 font-mono">{c.externalConversionId}</td>
                  <td className="py-2.5 pr-3 font-mono">{c.externalOrderId}</td>
                  <td className="py-2.5 pr-3">{formatThb(c.orderAmount)}</td>
                  <td className="py-2.5 pr-3 font-bold text-emerald-500">{formatThb(c.estimatedCommission)}</td>
                  <td className="py-2.5 pr-3">
                    <Badge
                      variant={
                        c.status === "APPROVED" || c.status === "PAID"
                          ? "success"
                          : c.status === "REJECTED"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {c.status}
                    </Badge>
                  </td>
                  <td className="py-2.5">{new Date(c.purchasedAt).toLocaleDateString("th-TH")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
