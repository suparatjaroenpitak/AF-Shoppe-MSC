"use client";

import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Wrench,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Zap,
  Save,
  Printer,
  Trash2,
  Share2,
} from "lucide-react";
import { useMscStore } from "@/hooks/use-store";
import {
  evaluatePcCompatibility,
  type PcSlot,
} from "@/features/pc-builder/compatibility";
import { PC_BUILDER_BUDGETS } from "@/config/constants";
import type { ProductCardDTO } from "@/types/product";
import { formatThb } from "@/lib/serialize";
import { BuyOnShopeeButton } from "@/components/product/buy-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const SLOTS: Array<{ slot: PcSlot; label: string }> = [
  { slot: "CPU", label: "CPU / โปรเซสเซอร์" },
  { slot: "MOTHERBOARD", label: "Motherboard / เมนบอร์ด" },
  { slot: "GPU", label: "Graphics Card / การ์ดจอ" },
  { slot: "RAM", label: "RAM / หน่วยความจำ" },
  { slot: "SSD", label: "SSD / NVMe" },
  { slot: "HDD", label: "HDD / ฮาร์ดดิสก์" },
  { slot: "PSU", label: "Power Supply / พาวเวอร์ซัพพลาย" },
  { slot: "CASE", label: "Computer Case / เคส" },
  { slot: "CPU_COOLER", label: "CPU Cooler / ชุดระบายความร้อน" },
  { slot: "MONITOR", label: "Monitor / จอมอนิเตอร์" },
  { slot: "KEYBOARD", label: "Keyboard / คีย์บอร์ด" },
  { slot: "MOUSE", label: "Mouse / เมาส์" },
];

export default function PcBuilderPage() {
  const parts = useMscStore((s) => s.pcBuildParts);
  const budget = useMscStore((s) => s.pcBuildBudget);
  const setPcPart = useMscStore((s) => s.setPcPart);
  const setPcBuildBudget = useMscStore((s) => s.setPcBuildBudget);
  const clearPcBuild = useMscStore((s) => s.clearPcBuild);
  const pushToast = useMscStore((s) => s.pushToast);

  const [activeSlot, setActiveSlot] = useState<PcSlot | null>(null);
  const [buildName, setBuildName] = useState("My Custom MSC PC Build");
  const [saving, setSaving] = useState(false);
  const [savedShareCode, setSavedShareCode] = useState<string | null>(null);

  const { data: slotProducts, isLoading: loadingSlot } = useQuery<{ items: ProductCardDTO[] }>({
    queryKey: ["pc-builder-slot", activeSlot],
    enabled: Boolean(activeSlot),
    queryFn: async () => {
      const res = await fetch(`/api/pc-builder?slot=${activeSlot}`);
      if (!res.ok) throw new Error("Failed to load parts");
      return res.json();
    },
  });

  const analysis = useMemo(() => evaluatePcCompatibility(parts), [parts]);
  const remainingBudget = budget - analysis.totalPrice;

  const handleSaveBuild = async () => {
    const items = Object.entries(parts)
      .filter(([, p]) => Boolean(p))
      .map(([slot, p]) => ({
        slot,
        productId: p!.id,
        quantity: 1,
      }));

    if (items.length === 0) {
      pushToast("กรุณาเลือกอุปกรณ์อย่างน้อย 1 ชิ้นก่อนบันทึก", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/pc-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: buildName,
          budgetTarget: budget,
          isPublic: true,
          items,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setSavedShareCode(json.build.shareCode);
      pushToast(`บันทึกสเปกสำเร็จ! รหัสแชร์: ${json.build.shareCode}`, "success");
    } catch (err) {
      pushToast((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    const url = savedShareCode
      ? `${window.location.origin}/pc-builder?share=${savedShareCode}`
      : window.location.href;
    await navigator.clipboard.writeText(url);
    pushToast("คัดลอกลิงก์แชร์สเปกคอมพิวเตอร์แล้ว", "success");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold flex items-center gap-2">
            <Wrench className="h-7 w-7 text-cyan-500" />
            PC Builder — จัดสเปกคอมพิวเตอร์
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            ตรวจสอบความเข้ากันได้ของ Socket, DDR, ขนาดเคส และกำลังไฟ PSU พร้อมปุ่มซื้อแยกแต่ละชิ้นผ่าน Shopee
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Export PDF / พิมพ์
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="h-4 w-4" />
            แชร์สเปก
          </Button>
          <Button variant="primary" size="sm" onClick={handleSaveBuild} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "กำลังบันทึก..." : "บันทึกสเปก"}
          </Button>
          <Button variant="ghost" size="sm" onClick={clearPcBuild}>
            <Trash2 className="h-4 w-4 text-rose-500" />
            ล้างรายการ
          </Button>
        </div>
      </div>

      {/* Budget Selector */}
      <div className="surface-card rounded-2xl p-5 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            เลือกงบประมาณเป้าหมาย
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">กำหนดงบเอง (บาท):</span>
            <input
              type="number"
              value={budget}
              onChange={(e) => setPcBuildBudget(Math.max(0, Number(e.target.value) || 0))}
              className="w-32 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1 text-xs font-bold"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {PC_BUILDER_BUDGETS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setPcBuildBudget(b)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                budget === b
                  ? "bg-blue-600 text-white"
                  : "border border-slate-300 dark:border-slate-700 hover:border-cyan-500"
              }`}
            >
              {formatThb(b)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Parts List */}
        <div className="lg:col-span-8 space-y-3">
          <div className="surface-card rounded-2xl p-4 flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-500 shrink-0">ชื่อชุดสเปก:</label>
            <input
              type="text"
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              className="flex-1 bg-transparent text-sm font-bold focus:outline-none"
            />
          </div>

          {SLOTS.map(({ slot, label }) => {
            const selected = parts[slot];
            return (
              <div
                key={slot}
                className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                    {label}
                  </span>
                  {selected ? (
                    <div className="mt-1">
                      <p className="font-semibold text-sm truncate">{selected.name}</p>
                      <p className="text-xs font-bold text-emerald-500 mt-0.5">
                        {formatThb(selected.price)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1">ยังไม่ได้เลือกอุปกรณ์</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                  {selected && (
                    <>
                      <BuyOnShopeeButton
                        productId={selected.id}
                        affiliateLink={selected.primaryAffiliateLink}
                        sourcePage="pc_builder"
                        subId="pcbuilder"
                        label="ซื้อชิ้นนี้"
                        size="sm"
                      />
                      <Button variant="ghost" size="sm" onClick={() => setPcPart(slot, null)}>
                        ลบ
                      </Button>
                    </>
                  )}
                  <Button
                    variant={selected ? "outline" : "primary"}
                    size="sm"
                    onClick={() => setActiveSlot(activeSlot === slot ? null : slot)}
                  >
                    {selected ? "เปลี่ยน" : "+ เลือกอุปกรณ์"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary & Compatibility Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="surface-card rounded-2xl p-5 space-y-4 sticky top-24">
            <h2 className="text-base font-bold">สรุปสเปก & ตรวจสอบความเข้ากันได้</h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="surface-elevated rounded-xl p-3">
                <span className="text-slate-500 block">ราคารวม</span>
                <span className="text-lg font-extrabold text-blue-600 dark:text-cyan-400">
                  {formatThb(analysis.totalPrice)}
                </span>
              </div>
              <div className="surface-elevated rounded-xl p-3">
                <span className="text-slate-500 block">งบประมาณคงเหลือ</span>
                <span
                  className={`text-lg font-extrabold ${
                    remainingBudget < 0 ? "text-rose-500" : "text-emerald-500"
                  }`}
                >
                  {formatThb(remainingBudget)}
                </span>
              </div>
            </div>

            <div className="surface-elevated rounded-xl p-3 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Zap className="h-4 w-4 text-amber-500" />
                กำลังไฟโดยประมาณ
              </span>
              <span className="font-bold">
                ~{analysis.estimatedWattage}W (แนะนำ PSU {analysis.recommendedPsuWattage}W+)
              </span>
            </div>

            {/* Overall Compatibility Badge */}
            <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-3">
              <span className="text-xs font-semibold">สถานะความเข้ากันได้</span>
              {analysis.overallStatus === "COMPATIBLE" && (
                <Badge variant="success">Compatible</Badge>
              )}
              {analysis.overallStatus === "WARNING" && (
                <Badge variant="warning">Warning</Badge>
              )}
              {analysis.overallStatus === "INCOMPATIBLE" && (
                <Badge variant="danger">Incompatible</Badge>
              )}
              {analysis.overallStatus === "UNKNOWN" && (
                <Badge variant="default">Unknown Compatibility</Badge>
              )}
            </div>

            {/* Detailed Checks */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {analysis.checks.length === 0 ? (
                <p className="text-xs text-slate-500">
                  เลือกอย่างน้อย 2 อุปกรณ์เพื่อเริ่มตรวจสอบความเข้ากันได้
                </p>
              ) : (
                analysis.checks.map((c) => (
                  <div
                    key={c.code}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {c.level === "COMPATIBLE" && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                      {c.level === "WARNING" && <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />}
                      {c.level === "INCOMPATIBLE" && <XCircle className="h-4 w-4 text-rose-500 shrink-0" />}
                      {c.level === "UNKNOWN" && <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />}
                      <span>{c.title}</span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{c.message}</p>
                  </div>
                ))
              )}
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              * ปุ่มซื้อแต่ละชิ้นจะเปิดลิงก์ Shopee Affiliate แยกตามรายการที่ผู้ใช้กดเท่านั้น ไม่มีการเปิดหลายลิงก์อัตโนมัติ
            </p>
          </div>
        </aside>
      </div>

      {/* Part Picker Modal */}
      {activeSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="surface-card w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-3xl flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 p-5">
              <h3 className="font-bold">เลือกอุปกรณ์สำหรับช่อง {activeSlot}</h3>
              <button
                type="button"
                onClick={() => setActiveSlot(null)}
                className="text-sm text-slate-400 hover:text-white"
              >
                ปิด ✕
              </button>
            </div>
            <div className="overflow-y-auto p-5 space-y-3">
              {loadingSlot ? (
                <p className="text-xs text-slate-500 text-center py-8">กำลังโหลดรายการอุปกรณ์...</p>
              ) : slotProducts && slotProducts.items.length > 0 ? (
                slotProducts.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-blue-500"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{item.name}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {item.specifications.slice(0, 4).map((s) => (
                          <span
                            key={s.id}
                            className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px]"
                          >
                            {s.specLabel}: {s.specValue}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-1.5">
                      <div className="text-sm font-bold text-blue-600 dark:text-cyan-400">
                        {formatThb(item.price)}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          setPcPart(activeSlot, item);
                          setActiveSlot(null);
                          pushToast(`เลือก ${item.name} แล้ว`, "success");
                        }}
                      >
                        เลือกชิ้นนี้
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-8">
                  ยังไม่มีสินค้าในหมวด {activeSlot} กรุณานำเข้าสินค้าและกำหนด PC Part Slot ในระบบ Admin
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
