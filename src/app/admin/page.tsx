"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Package,
  MousePointerClick,
  Coins,
  Link2,
  AlertTriangle,
  Download,
  RefreshCw,
} from "lucide-react";
import { formatThb } from "@/lib/serialize";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface OverviewResponse {
  overview: {
    totalProducts: number;
    totalCategories: number;
    totalAffiliateLinks: number;
    activeAffiliateLinks: number;
    clicksToday: number;
    clicksThisMonth: number;
    totalClicks: number;
    totalConversions: number;
    conversionRate: number;
    estimatedCommission: number;
    pendingCommission: number;
    approvedCommission: number;
    rejectedCommission: number;
    paidCommission: number;
    apiStatus: string;
    lastSynchronization: string | null;
    failedJobsCount: number;
    topProducts: Array<{
      productId: string;
      name: string;
      slug: string;
      price: number | null;
      clicks: number;
    }>;
  };
  dailyTrend: Array<{
    date: string;
    siteClicks: number;
    conversions: number;
    estimatedCommission: number;
    approvedCommission: number;
  }>;
}

export default function AdminDashboardPage() {
  const { data, isLoading, refetch } = useQuery<OverviewResponse>({
    queryKey: ["admin-analytics-overview"],
    queryFn: async () => {
      const res = await fetch("/api/admin/analytics?days=14");
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json();
    },
  });

  const ov = data?.overview;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Admin Dashboard</h1>
          <p className="text-xs text-slate-500">
            ภาพรวมสินค้า สถิติการคลิก และค่าคอมมิชชันจากรายงาน Shopee จริง (ไม่คำนวณคลิกเป็นรายได้)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={ov?.apiStatus === "CONFIGURED" ? "success" : "warning"}>
            API: {ov?.apiStatus === "CONFIGURED" ? "Shopee API Connected" : "Manual Import Mode"}
          </Badge>
          <a href="/api/admin/analytics?format=csv&days=30">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </a>
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {isLoading || !ov ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="surface-card h-24 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>สินค้าทั้งหมด</span>
                <Package className="h-4 w-4 text-blue-500" />
              </div>
              <p className="text-2xl font-extrabold">{ov.totalProducts.toLocaleString()}</p>
              <p className="text-[11px] text-slate-400">{ov.totalCategories} หมวดหมู่</p>
            </div>

            <div className="surface-card rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Affiliate Links</span>
                <Link2 className="h-4 w-4 text-cyan-500" />
              </div>
              <p className="text-2xl font-extrabold">{ov.activeAffiliateLinks.toLocaleString()}</p>
              <p className="text-[11px] text-slate-400">จากทั้งหมด {ov.totalAffiliateLinks} ลิงก์</p>
            </div>

            <div className="surface-card rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>คลิกวันนี้ / เดือนนี้</span>
                <MousePointerClick className="h-4 w-4 text-orange-500" />
              </div>
              <p className="text-2xl font-extrabold">
                {ov.clicksToday} / {ov.clicksThisMonth}
              </p>
              <p className="text-[11px] text-slate-400">Conversion Rate: {ov.conversionRate}%</p>
            </div>

            <div className="surface-card rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Failed Sync Jobs</span>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-2xl font-extrabold">{ov.failedJobsCount}</p>
              <p className="text-[11px] text-slate-400">
                Sync ล่าสุด: {ov.lastSynchronization ? new Date(ov.lastSynchronization).toLocaleDateString("th-TH") : "ยังไม่มี"}
              </p>
            </div>
          </div>

          {/* Commission Breakdown */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-4">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <Coins className="h-3.5 w-3.5 text-amber-500" /> Pending Commission
              </span>
              <p className="text-xl font-bold mt-1">{formatThb(ov.pendingCommission)}</p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <span className="text-xs text-slate-500">Approved Commission</span>
              <p className="text-xl font-bold text-emerald-500 mt-1">{formatThb(ov.approvedCommission)}</p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <span className="text-xs text-slate-500">Paid Commission</span>
              <p className="text-xl font-bold text-cyan-500 mt-1">{formatThb(ov.paidCommission)}</p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <span className="text-xs text-slate-500">Rejected Commission</span>
              <p className="text-xl font-bold text-rose-500 mt-1">{formatThb(ov.rejectedCommission)}</p>
            </div>
          </div>

          {/* Daily Clicks Chart */}
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold">สถิติการคลิกและ Conversion ย้อนหลัง 14 วัน</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="siteClicks" name="Site Clicks" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="conversions" name="Shopee Conversions" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Clicked Products */}
          <div className="surface-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">สินค้าที่ถูกคลิกมากที่สุด</h2>
            {ov.topProducts.length === 0 ? (
              <p className="text-xs text-slate-500">ยังไม่มีสถิติการคลิกสินค้า</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {ov.topProducts.map((p) => (
                  <div key={p.productId} className="flex items-center justify-between py-2.5 gap-4">
                    <Link href={`/products/${p.slug}`} className="font-semibold hover:text-blue-500 truncate">
                      {p.name}
                    </Link>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-slate-500">{formatThb(p.price)}</span>
                      <Badge variant="primary">{p.clicks} clicks</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
