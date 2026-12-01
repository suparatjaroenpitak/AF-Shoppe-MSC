"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMscStore } from "@/hooks/use-store";

export default function AdminSyncPage() {
  const pushToast = useMscStore((s) => s.pushToast);
  const [keyword, setKeyword] = useState("gaming notebook");
  const [categorySlug, setCategorySlug] = useState("gaming-notebook");

  const { data, refetch } = useQuery<{
    apiConfigured: boolean;
    jobs: Array<{
      id: string;
      jobType: string;
      status: string;
      progress: number;
      errorMessage: string | null;
      createdAt: string;
    }>;
  }>({
    queryKey: ["admin-sync-jobs"],
    queryFn: async () => {
      const res = await fetch("/api/admin/shopee-sync");
      return res.json();
    },
  });

  const triggerJob = async (jobType: string) => {
    const res = await fetch("/api/admin/shopee-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobType, keyword, categorySlug }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast(json.error || "ไม่สามารถเริ่ม Sync Job ได้", "error");
      return;
    }
    pushToast(`ส่งงาน ${jobType} เข้าคิว BullMQ แล้ว`, "success");
    refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Shopee Affiliate API & Background Sync</h1>
          <p className="text-xs text-slate-500">
            ควบคุม BullMQ Sync Jobs สำหรับอัปเดตราคา ค้นหาสินค้าใหม่ และดึงรายงาน Conversion
          </p>
        </div>
        <Badge variant={data?.apiConfigured ? "success" : "warning"}>
          {data?.apiConfigured ? "API Enabled" : "API Disabled (Manual Mode)"}
        </Badge>
      </div>

      <div className="surface-card rounded-2xl p-6 space-y-4 text-xs">
        <h2 className="text-sm font-bold">สั่งรัน Sync Job ด้วยตนเอง (Manual Trigger)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Keyword เช่น RTX 4060"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
          />
          <input
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            placeholder="Target Category Slug"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => triggerJob("PRODUCT_DISCOVERY")}>
            <Play className="h-3.5 w-3.5" /> Product Discovery
          </Button>
          <Button size="sm" variant="outline" onClick={() => triggerJob("FEATURED_PRICE_SYNC")}>
            <RefreshCw className="h-3.5 w-3.5" /> Featured Price Sync
          </Button>
          <Button size="sm" variant="outline" onClick={() => triggerJob("CONVERSION_REPORT_SYNC")}>
            Conversion Report Sync
          </Button>
        </div>
      </div>

      <div className="surface-card rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold">ประวัติ Sync Jobs</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
          {(data?.jobs ?? []).length === 0 ? (
            <p className="text-slate-500 py-4">ยังไม่มีประวัติ Sync Job</p>
          ) : (
            data?.jobs.map((j) => (
              <div key={j.id} className="flex items-center justify-between py-2.5 gap-4">
                <div>
                  <p className="font-semibold">{j.jobType}</p>
                  {j.errorMessage && <p className="text-rose-500">{j.errorMessage}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={j.status === "COMPLETED" ? "success" : j.status === "FAILED" ? "danger" : "default"}>
                    {j.status}
                  </Badge>
                  <span className="text-slate-400">{new Date(j.createdAt).toLocaleString("th-TH")}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
