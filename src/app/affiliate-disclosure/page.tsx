import React from "react";
import { AFFILIATE_DISCLOSURE, PRICE_DISCLAIMER } from "@/config/constants";

export default function AffiliateDisclosurePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold">Affiliate Disclosure — การเปิดเผยข้อมูลพันธมิตร</h1>
      <div className="surface-card rounded-2xl p-6 space-y-4 text-sm leading-relaxed">
        <p>{AFFILIATE_DISCLOSURE.th}</p>
        <p>{AFFILIATE_DISCLOSURE.en}</p>
        <h2 className="text-lg font-bold pt-2">ข้อจำกัดความรับผิดชอบด้านราคาและสินค้า</h2>
        <p>{PRICE_DISCLAIMER.th}</p>
        <p>
          MSC Computer Store ไม่ได้เป็นผู้จัดเก็บสินค้า จัดส่งสินค้า หรือรับชำระเงินโดยตรง
          ธุรกรรมการสั่งซื้อ การรับประกัน และบริการหลังการขายทั้งหมดดำเนินการบนแพลตฟอร์ม Shopee และร้านค้าผู้จำหน่ายบน Shopee
        </p>
      </div>
    </div>
  );
}
