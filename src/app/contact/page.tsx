import React from "react";
import { Mail, ShieldCheck } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold">ติดต่อ MSC Computer Store</h1>
      <div className="surface-card rounded-2xl p-6 space-y-4 text-sm">
        <p className="text-slate-600 dark:text-slate-300">
          หากพบข้อมูลสินค้าคลาดเคลื่อน ลิงก์สินค้ามีปัญหา หรือต้องการติดต่อสอบถามด้านข้อมูลและการคุ้มครองข้อมูลส่วนบุคคล (PDPA)
        </p>
        <div className="flex items-center gap-3 font-semibold text-blue-600 dark:text-cyan-400">
          <Mail className="h-5 w-5" />
          <span>contact@msccomputer.store</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2">
          <ShieldCheck className="h-4 w-4" />
          <span>สำหรับการติดตามพัสดุหรือคืนสินค้า กรุณาติดต่อผ่านศูนย์ช่วยเหลือของ Shopee โดยตรง</span>
        </div>
      </div>
    </div>
  );
}
