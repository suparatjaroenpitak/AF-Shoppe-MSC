import React from "react";
import Link from "next/link";
import { Cpu, ShieldCheck } from "lucide-react";
import { AFFILIATE_DISCLOSURE, PRICE_DISCLAIMER } from "@/config/constants";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#070C17]">
      <div className="mx-auto max-w-7xl px-4 py-12">
        {/* Mandatory Affiliate Disclosure & Price Disclaimer */}
        <div className="mb-10 rounded-2xl border border-blue-500/20 bg-blue-600/5 p-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-blue-600 dark:text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Affiliate Disclosure & Price Notice</span>
          </div>
          <p>{AFFILIATE_DISCLOSURE.th}</p>
          <p>{PRICE_DISCLAIMER.th}</p>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-base">
              <Cpu className="h-5 w-5 text-blue-500" />
              <span>MSC Computer Store</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              แพลตฟอร์มแนะนำและเปรียบเทียบสินค้าคอมพิวเตอร์ โน้ตบุ๊ก การ์ดจอ และอุปกรณ์ IT
              เชื่อมต่อ Shopee Affiliate อย่างเป็นทางการ พร้อมระบบจัดสเปกคอมพิวเตอร์และตรวจสอบความเข้ากันได้
            </p>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">หมวดหมู่ยอดนิยม</h3>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><Link href="/categories/gaming-notebook" className="hover:text-blue-500">Gaming Notebook</Link></li>
              <li><Link href="/categories/gpu" className="hover:text-blue-500">GPU / การ์ดจอ</Link></li>
              <li><Link href="/categories/cpu" className="hover:text-blue-500">CPU / โปรเซสเซอร์</Link></li>
              <li><Link href="/categories/monitor" className="hover:text-blue-500">จอมอนิเตอร์</Link></li>
              <li><Link href="/pc-builder" className="hover:text-blue-500">จัดสเปกคอมพิวเตอร์ (PC Builder)</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">คู่มือแนะนำ & Landing Pages</h3>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><Link href="/guides/gaming-laptop-budget" className="hover:text-blue-500">โน้ตบุ๊ก Gaming ราคาประหยัด</Link></li>
              <li><Link href="/guides/pc-20000-baht" className="hover:text-blue-500">คอมพิวเตอร์งบ 20,000 บาท</Link></li>
              <li><Link href="/guides/gpu-for-gaming" className="hover:text-blue-500">การ์ดจอสำหรับเล่นเกม</Link></li>
              <li><Link href="/guides/coding-laptop" className="hover:text-blue-500">โน้ตบุ๊กสำหรับเขียนโปรแกรม</Link></li>
              <li><Link href="/guides/ai-workstation" className="hover:text-blue-500">คอมพิวเตอร์สำหรับงาน AI & 3D</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 font-semibold">นโยบาย & ติดต่อเรา</h3>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li><Link href="/affiliate-disclosure" className="hover:text-blue-500">Affiliate Disclosure</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-blue-500">Privacy Policy (PDPA)</Link></li>
              <li><Link href="/terms" className="hover:text-blue-500">Terms & Conditions</Link></li>
              <li><Link href="/contact" className="hover:text-blue-500">ติดต่อ MSC Computer Store</Link></li>
              <li><Link href="/shopping-list" className="hover:text-blue-500">รายการที่ต้องการซื้อ</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} MSC Computer Store. All rights reserved.</p>
          <p>Independent Shopee Affiliate Partner — Not directly operated by Shopee.</p>
        </div>
      </div>
    </footer>
  );
}
