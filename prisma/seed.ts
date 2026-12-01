import { PrismaClient, RoleCode, PcPartSlot, ProductAvailability, ProductDataSource, AffiliateLinkSource, AffiliateLinkStatus, ArticleStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export const IT_CATEGORIES: Array<{ slug: string; nameTh: string; nameEn: string; icon: string; sortOrder: number }> = [
  { slug: "desktop-pc", nameTh: "คอมพิวเตอร์ตั้งโต๊ะ", nameEn: "Desktop PC", icon: "Monitor", sortOrder: 1 },
  { slug: "notebook", nameTh: "โน้ตบุ๊ก", nameEn: "Notebook", icon: "Laptop", sortOrder: 2 },
  { slug: "gaming-notebook", nameTh: "Gaming Notebook", nameEn: "Gaming Notebook", icon: "Gamepad2", sortOrder: 3 },
  { slug: "mini-pc", nameTh: "Mini PC", nameEn: "Mini PC", icon: "Cpu", sortOrder: 4 },
  { slug: "workstation", nameTh: "Workstation", nameEn: "Workstation", icon: "Server", sortOrder: 5 },
  { slug: "server", nameTh: "Server", nameEn: "Server", icon: "Database", sortOrder: 6 },
  { slug: "cpu", nameTh: "CPU", nameEn: "CPU / Processor", icon: "Cpu", sortOrder: 7 },
  { slug: "gpu", nameTh: "GPU / Graphics Card", nameEn: "Graphics Card", icon: "CircuitBoard", sortOrder: 8 },
  { slug: "motherboard", nameTh: "Motherboard", nameEn: "Motherboard", icon: "CircuitBoard", sortOrder: 9 },
  { slug: "ram", nameTh: "RAM", nameEn: "Memory (RAM)", icon: "MemoryStick", sortOrder: 10 },
  { slug: "ssd", nameTh: "SSD", nameEn: "Solid State Drive", icon: "HardDrive", sortOrder: 11 },
  { slug: "hdd", nameTh: "HDD", nameEn: "Hard Disk Drive", icon: "HardDrive", sortOrder: 12 },
  { slug: "power-supply", nameTh: "Power Supply", nameEn: "Power Supply (PSU)", icon: "Zap", sortOrder: 13 },
  { slug: "computer-case", nameTh: "Computer Case", nameEn: "PC Case", icon: "Box", sortOrder: 14 },
  { slug: "cpu-cooler", nameTh: "CPU Cooler", nameEn: "CPU Air Cooler", icon: "Fan", sortOrder: 15 },
  { slug: "liquid-cooling", nameTh: "Liquid Cooling", nameEn: "AIO Liquid Cooling", icon: "Droplets", sortOrder: 16 },
  { slug: "monitor", nameTh: "Monitor", nameEn: "Monitor", icon: "Monitor", sortOrder: 17 },
  { slug: "keyboard", nameTh: "Keyboard", nameEn: "Keyboard", icon: "Keyboard", sortOrder: 18 },
  { slug: "mouse", nameTh: "Mouse", nameEn: "Mouse", icon: "Mouse", sortOrder: 19 },
  { slug: "gaming-gear", nameTh: "Gaming Gear", nameEn: "Gaming Gear", icon: "Gamepad2", sortOrder: 20 },
  { slug: "printer", nameTh: "Printer", nameEn: "Printer", icon: "Printer", sortOrder: 21 },
  { slug: "scanner", nameTh: "Scanner", nameEn: "Scanner", icon: "ScanLine", sortOrder: 22 },
  { slug: "router", nameTh: "Router", nameEn: "Router", icon: "Wifi", sortOrder: 23 },
  { slug: "switch", nameTh: "Switch", nameEn: "Network Switch", icon: "Network", sortOrder: 24 },
  { slug: "network-equipment", nameTh: "Network Equipment", nameEn: "Network Equipment", icon: "Globe", sortOrder: 25 },
  { slug: "nas", nameTh: "NAS", nameEn: "Network Attached Storage", icon: "Server", sortOrder: 26 },
  { slug: "ups", nameTh: "UPS", nameEn: "Uninterruptible Power Supply", icon: "BatteryCharging", sortOrder: 27 },
  { slug: "webcam", nameTh: "Webcam", nameEn: "Webcam", icon: "Camera", sortOrder: 28 },
  { slug: "microphone", nameTh: "Microphone", nameEn: "Microphone", icon: "Mic", sortOrder: 29 },
  { slug: "headphone", nameTh: "Headphone", nameEn: "Headphone / Headset", icon: "Headphones", sortOrder: 30 },
  { slug: "software", nameTh: "Software", nameEn: "Software & Licenses", icon: "AppWindow", sortOrder: 31 },
  { slug: "it-accessories", nameTh: "อุปกรณ์ IT", nameEn: "IT Accessories", icon: "Usb", sortOrder: 32 },
  { slug: "computer-parts", nameTh: "อะไหล่คอมพิวเตอร์", nameEn: "Computer Parts", icon: "Wrench", sortOrder: 33 },
  { slug: "repair-tools", nameTh: "อุปกรณ์ซ่อมคอมพิวเตอร์", nameEn: "Computer Repair Tools", icon: "Hammer", sortOrder: 34 },
];

const BRANDS = [
  { slug: "amd", name: "AMD", isFeatured: true },
  { slug: "intel", name: "Intel", isFeatured: true },
  { slug: "nvidia", name: "NVIDIA", isFeatured: true },
  { slug: "asus", name: "ASUS", isFeatured: true },
  { slug: "msi", name: "MSI", isFeatured: true },
  { slug: "gigabyte", name: "GIGABYTE", isFeatured: true },
  { slug: "corsair", name: "Corsair", isFeatured: true },
  { slug: "kingston", name: "Kingston", isFeatured: true },
  { slug: "samsung", name: "Samsung", isFeatured: true },
  { slug: "lenovo", name: "Lenovo", isFeatured: true },
  { slug: "acer", name: "Acer", isFeatured: true },
  { slug: "dell", name: "Dell", isFeatured: false },
  { slug: "logitech", name: "Logitech", isFeatured: true },
  { slug: "nzxt", name: "NZXT", isFeatured: false },
  { slug: "cooler-master", name: "Cooler Master", isFeatured: false },
  { slug: "deepcool", name: "DeepCool", isFeatured: false },
  { slug: "lg", name: "LG", isFeatured: false },
];

async function main() {
  console.log("Seeding MSC Computer Store database...");

  // 1. Roles
  const adminRole = await prisma.role.upsert({
    where: { code: RoleCode.ADMIN },
    update: {},
    create: {
      code: RoleCode.ADMIN,
      name: "Administrator",
      description: "Full access to all MSC Computer Store operations",
      permissions: ["*"],
    },
  });

  const editorRole = await prisma.role.upsert({
    where: { code: RoleCode.EDITOR },
    update: {},
    create: {
      code: RoleCode.EDITOR,
      name: "Content & Catalog Editor",
      description: "Manage products, specs, banners, and articles",
      permissions: ["products:write", "articles:write", "banners:write", "affiliate:read"],
    },
  });

  await prisma.role.upsert({
    where: { code: RoleCode.CUSTOMER },
    update: {},
    create: {
      code: RoleCode.CUSTOMER,
      name: "Customer",
      description: "Storefront shopper with wishlist and saved PC builds",
      permissions: ["wishlist:write", "pcbuild:write"],
    },
  });

  // 2. Default Admin & Editor users (Change passwords in production!)
  const adminPass = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || "Admin@MSC2026!", 12);
  const editorPass = await bcrypt.hash(process.env.SEED_EDITOR_PASSWORD || "Editor@MSC2026!", 12);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@msccomputer.store" },
    update: {},
    create: {
      email: "admin@msccomputer.store",
      name: "MSC Admin",
      passwordHash: adminPass,
      roleCode: RoleCode.ADMIN,
      roleId: adminRole.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "editor@msccomputer.store" },
    update: {},
    create: {
      email: "editor@msccomputer.store",
      name: "MSC Editor",
      passwordHash: editorPass,
      roleCode: RoleCode.EDITOR,
      roleId: editorRole.id,
    },
  });

  // 3. Categories (34 IT Categories)
  const categoryMap = new Map<string, string>();
  for (const cat of IT_CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nameTh: cat.nameTh, nameEn: cat.nameEn, icon: cat.icon, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 4. Brands
  const brandMap = new Map<string, string>();
  for (const b of BRANDS) {
    const record = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { isFeatured: b.isFeatured },
      create: b,
    });
    brandMap.set(b.slug, record.id);
  }

  // 5. Default Campaign
  await prisma.affiliateCampaign.upsert({
    where: { code: "mscwebsite" },
    update: {},
    create: {
      code: "mscwebsite",
      name: "MSC Website Default Campaign",
      description: "Primary storefront affiliate tracking campaign",
      defaultSubId: "mscwebsite",
      isActive: true,
    },
  });

  // 6. Demo Shop & Demo Catalog (Strictly tagged isDemo: true)
  const includeDemo = process.env.SEED_INCLUDE_DEMO !== "false";
  if (includeDemo) {
    const demoShop = await prisma.shop.upsert({
      where: { externalShopId: "DEMO_SHOP_100001" },
      update: {},
      create: {
        externalShopId: "DEMO_SHOP_100001",
        name: "MSC Official Partner Shop (Demo)",
        slug: "msc-official-partner-demo",
        shopUrl: "https://shopee.co.th",
        isOfficialMall: true,
        isDemo: true,
      },
    });

    const demoProducts = [
      {
        slug: "amd-ryzen-5-7600-am5-demo",
        externalProductId: "DEMO_ITEM_1001",
        name: "AMD Ryzen 5 7600 6-Core 12-Thread AM5 Processor",
        nameEn: "AMD Ryzen 5 7600 6-Core 12-Thread AM5 Processor",
        categorySlug: "cpu",
        brandSlug: "amd",
        pcPartSlot: PcPartSlot.CPU,
        price: 7290,
        originalPrice: 8290,
        discountPercent: 12.06,
        isFeatured: true,
        isBestSeller: true,
        specs: [
          { specKey: "socket", specLabel: "Socket", specValue: "AM5" },
          { specKey: "cores", specLabel: "Cores / Threads", specValue: "6 Cores / 12 Threads" },
          { specKey: "tdp_watts", specLabel: "TDP", specValue: "65W", numericValue: 65, unit: "W" },
          { specKey: "ram_type", specLabel: "Memory Support", specValue: "DDR5" },
        ],
      },
      {
        slug: "msi-pro-b650m-a-wifi-am5-demo",
        externalProductId: "DEMO_ITEM_1002",
        name: "MSI PRO B650M-A WIFI DDR5 AM5 Micro-ATX Motherboard",
        nameEn: "MSI PRO B650M-A WIFI DDR5 AM5 Micro-ATX Motherboard",
        categorySlug: "motherboard",
        brandSlug: "msi",
        pcPartSlot: PcPartSlot.MOTHERBOARD,
        price: 5490,
        originalPrice: 5990,
        discountPercent: 8.35,
        isFeatured: true,
        specs: [
          { specKey: "socket", specLabel: "Socket", specValue: "AM5" },
          { specKey: "chipset", specLabel: "Chipset", specValue: "B650" },
          { specKey: "ram_type", specLabel: "RAM Type", specValue: "DDR5" },
          { specKey: "max_ram_gb", specLabel: "Max RAM", specValue: "192GB", numericValue: 192, unit: "GB" },
          { specKey: "form_factor", specLabel: "Form Factor", specValue: "Micro-ATX" },
          { specKey: "storage_interface", specLabel: "Storage Interface", specValue: "M.2 NVMe PCIe 4.0, SATA" },
        ],
      },
      {
        slug: "asus-dual-rtx-4060-oc-8gb-demo",
        externalProductId: "DEMO_ITEM_1003",
        name: "ASUS Dual GeForce RTX 4060 OC Edition 8GB GDDR6",
        nameEn: "ASUS Dual GeForce RTX 4060 OC Edition 8GB GDDR6",
        categorySlug: "gpu",
        brandSlug: "asus",
        pcPartSlot: PcPartSlot.GPU,
        price: 10900,
        originalPrice: 11900,
        discountPercent: 8.4,
        isFeatured: true,
        isRecommended: true,
        isFlashSale: true,
        specs: [
          { specKey: "gpu", specLabel: "GPU", specValue: "GeForce RTX 4060" },
          { specKey: "vram_gb", specLabel: "VRAM", specValue: "8GB GDDR6", numericValue: 8, unit: "GB" },
          { specKey: "tdp_watts", specLabel: "TDP", specValue: "115W", numericValue: 115, unit: "W" },
          { specKey: "gpu_length_mm", specLabel: "Length", specValue: "227mm", numericValue: 227, unit: "mm" },
          { specKey: "power_connector", specLabel: "Power Connector", specValue: "1x 8-pin PCIe" },
        ],
      },
      {
        slug: "kingston-fury-beast-32gb-ddr5-6000-demo",
        externalProductId: "DEMO_ITEM_1004",
        name: "Kingston FURY Beast 32GB (16GBx2) DDR5 6000MHz",
        nameEn: "Kingston FURY Beast 32GB (16GBx2) DDR5 6000MHz",
        categorySlug: "ram",
        brandSlug: "kingston",
        pcPartSlot: PcPartSlot.RAM,
        price: 3890,
        originalPrice: 4290,
        discountPercent: 9.32,
        isBestSeller: true,
        specs: [
          { specKey: "ram_type", specLabel: "RAM Type", specValue: "DDR5" },
          { specKey: "ram_gb", specLabel: "Capacity", specValue: "32GB", numericValue: 32, unit: "GB" },
          { specKey: "ram_speed", specLabel: "Speed", specValue: "6000MHz", numericValue: 6000, unit: "MHz" },
        ],
      },
      {
        slug: "samsung-990-pro-1tb-nvme-ssd-demo",
        externalProductId: "DEMO_ITEM_1005",
        name: "Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2 SSD",
        nameEn: "Samsung 990 PRO 1TB PCIe 4.0 NVMe M.2 SSD",
        categorySlug: "ssd",
        brandSlug: "samsung",
        pcPartSlot: PcPartSlot.SSD,
        price: 3490,
        originalPrice: 3990,
        discountPercent: 12.53,
        isBestSeller: true,
        specs: [
          { specKey: "storage", specLabel: "Capacity", specValue: "1TB", numericValue: 1000, unit: "GB" },
          { specKey: "storage_interface", specLabel: "Interface", specValue: "M.2 NVMe PCIe 4.0" },
        ],
      },
      {
        slug: "corsair-rm750e-750w-80plus-gold-demo",
        externalProductId: "DEMO_ITEM_1006",
        name: "Corsair RM750e 750W 80 PLUS Gold Fully Modular PSU",
        nameEn: "Corsair RM750e 750W 80 PLUS Gold Fully Modular PSU",
        categorySlug: "power-supply",
        brandSlug: "corsair",
        pcPartSlot: PcPartSlot.PSU,
        price: 3590,
        originalPrice: 3990,
        discountPercent: 10.03,
        specs: [
          { specKey: "psu_wattage", specLabel: "Wattage", specValue: "750W", numericValue: 750, unit: "W" },
          { specKey: "power_connector", specLabel: "PCIe Connectors", specValue: "3x 8-pin PCIe, 1x 12VHPWR" },
        ],
      },
      {
        slug: "nzxt-h5-flow-mid-tower-case-demo",
        externalProductId: "DEMO_ITEM_1007",
        name: "NZXT H5 Flow Compact Mid-Tower ATX Airflow Case",
        nameEn: "NZXT H5 Flow Compact Mid-Tower ATX Airflow Case",
        categorySlug: "computer-case",
        brandSlug: "nzxt",
        pcPartSlot: PcPartSlot.CASE,
        price: 3190,
        originalPrice: 3490,
        discountPercent: 8.6,
        specs: [
          { specKey: "supported_form_factors", specLabel: "Motherboard Support", specValue: "ATX, Micro-ATX, Mini-ITX" },
          { specKey: "max_gpu_length_mm", specLabel: "Max GPU Length", specValue: "365mm", numericValue: 365, unit: "mm" },
          { specKey: "max_cooler_height_mm", specLabel: "Max Cooler Height", specValue: "165mm", numericValue: 165, unit: "mm" },
        ],
      },
      {
        slug: "deepcool-ak400-cpu-cooler-demo",
        externalProductId: "DEMO_ITEM_1008",
        name: "DeepCool AK400 Performance CPU Air Cooler",
        nameEn: "DeepCool AK400 Performance CPU Air Cooler",
        categorySlug: "cpu-cooler",
        brandSlug: "deepcool",
        pcPartSlot: PcPartSlot.CPU_COOLER,
        price: 1090,
        originalPrice: 1290,
        discountPercent: 15.5,
        specs: [
          { specKey: "supported_sockets", specLabel: "Socket Support", specValue: "AM5, AM4, LGA1700, LGA1200" },
          { specKey: "cooler_height_mm", specLabel: "Height", specValue: "155mm", numericValue: 155, unit: "mm" },
        ],
      },
      {
        slug: "lenovo-loq-15-rtx4060-gaming-notebook-demo",
        externalProductId: "DEMO_ITEM_1009",
        name: "Lenovo LOQ 15 Gaming Notebook Ryzen 7 / RTX 4060 / 16GB / 512GB / 144Hz",
        nameEn: "Lenovo LOQ 15 Gaming Notebook Ryzen 7 RTX 4060 16GB 512GB 144Hz",
        categorySlug: "gaming-notebook",
        brandSlug: "lenovo",
        pcPartSlot: null,
        price: 32990,
        originalPrice: 36990,
        discountPercent: 10.81,
        isFeatured: true,
        isRecommended: true,
        isFlashSale: true,
        specs: [
          { specKey: "cpu", specLabel: "CPU", specValue: "AMD Ryzen 7 7435HS" },
          { specKey: "gpu", specLabel: "GPU", specValue: "NVIDIA GeForce RTX 4060 8GB" },
          { specKey: "ram_gb", specLabel: "RAM", specValue: "16GB DDR5", numericValue: 16, unit: "GB" },
          { specKey: "storage", specLabel: "Storage", specValue: "512GB NVMe SSD", numericValue: 512, unit: "GB" },
          { specKey: "screen_size", specLabel: "Screen Size", specValue: "15.6 inch FHD", numericValue: 15.6, unit: "inch" },
          { specKey: "refresh_rate", specLabel: "Refresh Rate", specValue: "144Hz", numericValue: 144, unit: "Hz" },
        ],
      },
      {
        slug: "lg-ultragear-27-1440p-180hz-monitor-demo",
        externalProductId: "DEMO_ITEM_1010",
        name: "LG UltraGear 27GS75Q-B 27\" QHD IPS 180Hz 1ms Gaming Monitor",
        nameEn: "LG UltraGear 27GS75Q-B 27 inch QHD IPS 180Hz Gaming Monitor",
        categorySlug: "monitor",
        brandSlug: "lg",
        pcPartSlot: PcPartSlot.MONITOR,
        price: 7990,
        originalPrice: 8990,
        discountPercent: 11.12,
        isRecommended: true,
        specs: [
          { specKey: "screen_size", specLabel: "Screen Size", specValue: "27 inch QHD IPS", numericValue: 27, unit: "inch" },
          { specKey: "refresh_rate", specLabel: "Refresh Rate", specValue: "180Hz", numericValue: 180, unit: "Hz" },
        ],
      },
    ];

    for (const p of demoProducts) {
      const catId = categoryMap.get(p.categorySlug);
      const bId = brandMap.get(p.brandSlug);
      if (!catId) continue;

      const product = await prisma.product.upsert({
        where: {
          externalShopId_externalProductId: {
            externalShopId: demoShop.externalShopId,
            externalProductId: p.externalProductId,
          },
        },
        update: {},
        create: {
          slug: p.slug,
          externalProductId: p.externalProductId,
          externalShopId: demoShop.externalShopId,
          name: p.name,
          nameEn: p.nameEn,
          shortDescription: `[Demo Seed Data] ${p.name} — กรุณานำเข้าสินค้าจริงและ Affiliate URL จาก Shopee Dashboard หรือ Shopee Affiliate Open API`,
          productUrl: `https://shopee.co.th/product/100001/${p.externalProductId.replace("DEMO_ITEM_", "")}`,
          price: p.price,
          priceMin: p.price,
          priceMax: p.price,
          originalPrice: p.originalPrice,
          discountPercent: p.discountPercent,
          availability: ProductAvailability.IN_STOCK,
          dataSource: ProductDataSource.MANUAL_IMPORT,
          isFeatured: Boolean(p.isFeatured),
          isFlashSale: Boolean(p.isFlashSale),
          isBestSeller: Boolean(p.isBestSeller),
          isRecommended: Boolean(p.isRecommended),
          isDemo: true,
          pcPartSlot: p.pcPartSlot,
          categoryId: catId,
          brandId: bId,
          shopId: demoShop.id,
          lastSyncedAt: new Date(),
        },
      });

      for (const spec of p.specs) {
        await prisma.productSpecification.upsert({
          where: { productId_specKey: { productId: product.id, specKey: spec.specKey } },
          update: {},
          create: {
            productId: product.id,
            specKey: spec.specKey,
            specLabel: spec.specLabel,
            specValue: spec.specValue,
            numericValue: "numericValue" in spec ? spec.numericValue : null,
            unit: "unit" in spec ? spec.unit : null,
            sourceNote: "Manufacturer Official Spec (Demo Seed)",
          },
        });
      }

      // Demo link intentionally marked PENDING_VERIFICATION so Buy Button stays safely gated until real Shopee Affiliate URL is provided
      const existingLink = await prisma.affiliateLink.findFirst({ where: { productId: product.id } });
      if (!existingLink) {
        await prisma.affiliateLink.create({
          data: {
            productId: product.id,
            originUrl: product.productUrl,
            affiliateUrl: product.productUrl,
            status: AffiliateLinkStatus.PENDING_VERIFICATION,
            source: AffiliateLinkSource.MANUAL,
            isPrimary: true,
            isVerified: false,
            subIds: ["mscwebsite", p.categorySlug],
          },
        });
      }

      const existingHistory = await prisma.priceHistory.findFirst({ where: { productId: product.id } });
      if (!existingHistory) {
        await prisma.priceHistory.create({
          data: {
            productId: product.id,
            price: p.price,
            priceMin: p.price,
            priceMax: p.price,
          },
        });
      }
    }
  }

  // 7. Initial SEO Articles
  await prisma.article.upsert({
    where: { slug: "how-to-build-pc-20000-baht-2026" },
    update: {},
    create: {
      slug: "how-to-build-pc-20000-baht-2026",
      title: "แนวทางจัดสเปกคอมพิวเตอร์งบ 20,000 บาท สำหรับเล่นเกมและทำงาน",
      excerpt: "สรุปหลักการเลือก CPU, GPU, RAM และ Power Supply ให้คุ้มค่าในงบ 20,000 บาท พร้อมเช็กความเข้ากันได้ด้วย MSC PC Builder",
      content: "## หลักการจัดสเปกคอมพิวเตอร์งบ 20,000 บาท\n\nการเลือกอุปกรณ์คอมพิวเตอร์ในงบ 20,000 บาทควรให้ความสำคัญกับสมดุลระหว่าง CPU และการ์ดจอ รวมถึง Power Supply ที่มีมาตรฐาน 80 PLUS เพื่อความเสถียรระยะยาว...\n\n*ราคาและโปรโมชั่นบน Shopee อาจมีการเปลี่ยนแปลง กรุณาตรวจสอบราคาล่าสุดก่อนสั่งซื้อ*",
      category: "PC_BUILDING",
      tags: ["จัดสเปกคอม", "งบ 20000", "PC Builder"],
      metaTitle: "จัดสเปกคอมพิวเตอร์งบ 20,000 บาท | MSC Computer Store",
      metaDescription: "คู่มือจัดสเปกคอมพิวเตอร์งบ 20,000 บาท เลือกอะไหล่คอมให้เข้ากันได้ 100% พร้อมลิงก์เช็กราคาล่าสุดบน Shopee",
      status: ArticleStatus.PUBLISHED,
      publishedAt: new Date(),
      authorId: adminUser.id,
    },
  });

  // 8. Site Settings
  await prisma.siteSetting.upsert({
    where: { key: "site_config" },
    update: {},
    create: {
      key: "site_config",
      description: "Core MSC Computer Store site configuration",
      value: {
        siteName: "MSC Computer Store",
        defaultLocale: "th",
        supportedLocales: ["th", "en"],
        affiliateDisclosureTh:
          "MSC Computer Store เข้าร่วมโปรแกรม Shopee Affiliate เว็บไซต์อาจได้รับค่าคอมมิชชันเมื่อคุณสั่งซื้อสินค้าผ่านลิงก์บนเว็บไซต์ โดยไม่มีค่าใช้จ่ายเพิ่มเติมสำหรับผู้ซื้อ",
        priceDisclaimerTh:
          "ราคา ส่วนลด และสถานะสินค้าอาจเปลี่ยนแปลงได้ตลอดเวลา กรุณาตรวจสอบราคาและเงื่อนไขจริงบนเว็บไซต์ Shopee ก่อนทำการสั่งซื้อ",
      },
    },
  });

  console.log("MSC Computer Store seed completed.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
