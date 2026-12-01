import React from "react";

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold">นโยบายความเป็นส่วนตัว (Privacy Policy & PDPA)</h1>
      <div className="surface-card rounded-2xl p-6 space-y-4 text-sm leading-relaxed">
        <p>
          MSC Computer Store เคารพความเป็นส่วนตัวของผู้ใช้งานและปฏิบัติตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)
        </p>
        <h2 className="text-lg font-bold">1. ข้อมูลที่เราจัดเก็บ</h2>
        <p>
          เว็บไซต์จัดเก็บเฉพาะข้อมูลที่จำเป็นต่อการให้บริการ เช่น สถิติการคลิกลิงก์สินค้าแบบไม่ระบุตัวตน (Hash ของ Session/User-Agent)
          รายการโปรดและรายการจัดสเปกคอมพิวเตอร์ที่ผู้ใช้บันทึกไว้ และข้อมูลบัญชีสำหรับผู้ดูแลระบบ
        </p>
        <h2 className="text-lg font-bold">2. การใช้คุกกี้และลิงก์ภายนอก</h2>
        <p>
          เมื่อท่านคลิกปุ่มซื้อสินค้า ระบบจะนำท่านไปยังเว็บไซต์ Shopee ซึ่งมีนโยบายความเป็นส่วนตัวและเงื่อนไขการใช้งานแยกต่างหากจาก MSC Computer Store
        </p>
        <h2 className="text-lg font-bold">3. สิทธิของเจ้าของข้อมูล</h2>
        <p>
          ท่านสามารถติดต่อขอลบ แก้ไข หรือสอบถามข้อมูลส่วนบุคคลของท่านได้ผ่านหน้าติดต่อเรา
        </p>
      </div>
    </div>
  );
}
