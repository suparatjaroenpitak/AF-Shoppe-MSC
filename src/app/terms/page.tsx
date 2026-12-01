import React from "react";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold">ข้อกำหนดและเงื่อนไขการใช้งาน (Terms & Conditions)</h1>
      <div className="surface-card rounded-2xl p-6 space-y-4 text-sm leading-relaxed">
        <p>
          1. ข้อมูลสินค้า ราคา ส่วนลด และโปรโมชั่นบน MSC Computer Store แสดงเพื่อประกอบการตัดสินใจเท่านั้น
          ราคาจริงและเงื่อนไขการสั่งซื้อให้ยึดตามหน้าสินค้าบน Shopee ณ เวลาที่ทำรายการ
        </p>
        <p>
          2. ผลการตรวจสอบความเข้ากันได้ในระบบ PC Builder อ้างอิงจากสเปกที่บันทึกไว้ หากข้อมูลสเปกไม่ครบถ้วน
          ระบบจะแสดงสถานะ Unknown Compatibility ผู้ใช้ควรตรวจสอบคู่มือผู้ผลิตเพิ่มเติมก่อนสั่งซื้อ
        </p>
      </div>
    </div>
  );
}
