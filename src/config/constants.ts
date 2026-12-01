export const SITE_CONFIG = {
  name: "MSC Computer Store",
  taglineTh: "ศูนย์รวมสินค้าไอที คอมพิวเตอร์ จัดสเปกคอม พร้อมเช็กราคาผ่าน Shopee",
  taglineEn: "Modern IT & Computer Affiliate E-Commerce Platform powered by Shopee",
  currency: "THB",
  localeDefault: "th" as const,
};

/**
 * Official Shopee Thailand & Shopee Affiliate Short Link Domain Allowlist
 * Used for SSRF prevention, Open Redirect protection, and Affiliate URL validation.
 */
export const ALLOWED_SHOPEE_DOMAINS = [
  "shopee.co.th",
  "www.shopee.co.th",
  "s.shopee.co.th",
  "shope.ee",
  "shp.ee",
] as const;

export const ALLOWED_AFFILIATE_SHORT_DOMAINS = [
  "s.shopee.co.th",
  "shope.ee",
  "shp.ee",
  "shopee.co.th",
  "www.shopee.co.th",
] as const;

/**
 * Shopee Affiliate Open API Sub ID constraints:
 * Maximum 5 subIds per request; alphanumeric, underscore, hyphen; max 50 chars each.
 */
export const SHOPEE_SUB_ID_LIMITS = {
  maxCount: 5,
  maxLength: 50,
  pattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export const PC_BUILDER_BUDGETS = [
  10000,
  15000,
  20000,
  25000,
  30000,
  40000,
  50000,
  100000,
] as const;

export const AFFILIATE_DISCLOSURE = {
  th: "MSC Computer Store เข้าร่วมโปรแกรม Shopee Affiliate เว็บไซต์อาจได้รับค่าคอมมิชชันเมื่อคุณสั่งซื้อสินค้าผ่านลิงก์บนเว็บไซต์ โดยไม่มีค่าใช้จ่ายเพิ่มเติมสำหรับผู้ซื้อ",
  en: "MSC Computer Store participates in the Shopee Affiliate Program. We may earn a commission from qualifying purchases made through links on this site at no extra cost to you.",
};

export const PRICE_DISCLAIMER = {
  th: "ราคา โปรโมชั่น และสถานะสินค้าอาจมีการเปลี่ยนแปลงได้ตลอดเวลา กรุณาตรวจสอบราคาจริงและเงื่อนไขบนเว็บไซต์ Shopee ก่อนทำการสั่งซื้อ",
  en: "Prices, promotions, and product availability are subject to change. Please verify the current price and terms directly on Shopee before purchasing.",
};
