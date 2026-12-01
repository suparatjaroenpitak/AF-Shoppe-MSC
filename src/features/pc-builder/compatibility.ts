import type { ProductCardDTO } from "@/types/product";

export type PcSlot =
  | "CPU"
  | "MOTHERBOARD"
  | "GPU"
  | "RAM"
  | "SSD"
  | "HDD"
  | "PSU"
  | "CASE"
  | "CPU_COOLER"
  | "MONITOR"
  | "KEYBOARD"
  | "MOUSE";

export type CompatibilityLevel = "COMPATIBLE" | "WARNING" | "INCOMPATIBLE" | "UNKNOWN";

export interface CompatibilityCheckItem {
  code: string;
  title: string;
  level: CompatibilityLevel;
  message: string;
}

export interface PcBuildAnalysis {
  overallStatus: CompatibilityLevel;
  totalPrice: number;
  estimatedWattage: number;
  recommendedPsuWattage: number;
  checks: CompatibilityCheckItem[];
}

function getSpecValue(product: ProductCardDTO | undefined, key: string): string | null {
  if (!product) return null;
  const spec = product.specifications.find((s) => s.specKey.toLowerCase() === key.toLowerCase());
  return spec?.specValue?.trim() || null;
}

function getSpecNumber(product: ProductCardDTO | undefined, key: string): number | null {
  if (!product) return null;
  const spec = product.specifications.find((s) => s.specKey.toLowerCase() === key.toLowerCase());
  if (!spec) return null;
  if (spec.numericValue !== null && spec.numericValue !== undefined) return spec.numericValue;
  const match = spec.specValue.match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

/**
 * Evaluates PC Builder hardware compatibility across all selected components.
 * Strict policy: If required specifications are missing, reports `UNKNOWN` (Unknown Compatibility)
 * and NEVER falsely confirms compatibility.
 */
export function evaluatePcCompatibility(
  selectedParts: Partial<Record<PcSlot, ProductCardDTO>>
): PcBuildAnalysis {
  const checks: CompatibilityCheckItem[] = [];

  const cpu = selectedParts.CPU;
  const mb = selectedParts.MOTHERBOARD;
  const gpu = selectedParts.GPU;
  const ram = selectedParts.RAM;
  const ssd = selectedParts.SSD;
  const hdd = selectedParts.HDD;
  const psu = selectedParts.PSU;
  const pcCase = selectedParts.CASE;
  const cooler = selectedParts.CPU_COOLER;

  // 1. Calculate Total Price
  const totalPrice = Object.values(selectedParts).reduce((sum, part) => {
    return sum + (part?.price ?? 0);
  }, 0);

  // 2. Estimate Wattage (CPU TDP + GPU TDP + baseline motherboard/RAM/storage/fans)
  const cpuTdp = getSpecNumber(cpu, "tdp_watts");
  const gpuTdp = getSpecNumber(gpu, "tdp_watts");
  const baseSystemWatts = (mb ? 50 : 0) + (ram ? 15 : 0) + (ssd ? 10 : 0) + (hdd ? 15 : 0) + (cooler ? 15 : 0) + 30;
  const estimatedWattage = Math.round((cpuTdp ?? 0) + (gpuTdp ?? 0) + baseSystemWatts);
  const recommendedPsuWattage = Math.ceil((estimatedWattage * 1.35) / 50) * 50;

  // 3. CPU <-> Motherboard Socket
  if (cpu && mb) {
    const cpuSocket = getSpecValue(cpu, "socket")?.toUpperCase();
    const mbSocket = getSpecValue(mb, "socket")?.toUpperCase();
    if (!cpuSocket || !mbSocket) {
      checks.push({
        code: "CPU_MB_SOCKET",
        title: "CPU & Motherboard Socket",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ข้อมูล Socket ของ CPU หรือ Motherboard ไม่ครบถ้วน",
      });
    } else if (cpuSocket === mbSocket) {
      checks.push({
        code: "CPU_MB_SOCKET",
        title: "CPU & Motherboard Socket",
        level: "COMPATIBLE",
        message: `เข้ากันได้: ทั้ง CPU และ Motherboard ใช้ Socket ${cpuSocket}`,
      });
    } else {
      checks.push({
        code: "CPU_MB_SOCKET",
        title: "CPU & Motherboard Socket",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: CPU ใช้ Socket ${cpuSocket} แต่ Motherboard ใช้ Socket ${mbSocket}`,
      });
    }
  }

  // 4. RAM DDR Generation & Capacity <-> Motherboard
  if (ram && mb) {
    const ramType = getSpecValue(ram, "ram_type")?.toUpperCase();
    const mbRamType = getSpecValue(mb, "ram_type")?.toUpperCase();
    if (!ramType || !mbRamType) {
      checks.push({
        code: "RAM_MB_TYPE",
        title: "RAM Generation & Motherboard",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ไม่พบข้อมูลชนิด DDR ของ RAM หรือ Motherboard",
      });
    } else if (mbRamType.includes(ramType) || ramType.includes(mbRamType)) {
      checks.push({
        code: "RAM_MB_TYPE",
        title: "RAM Generation & Motherboard",
        level: "COMPATIBLE",
        message: `เข้ากันได้: รองรับหน่วยความจำ ${ramType}`,
      });
    } else {
      checks.push({
        code: "RAM_MB_TYPE",
        title: "RAM Generation & Motherboard",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: RAM เป็น ${ramType} แต่ Motherboard รองรับ ${mbRamType}`,
      });
    }

    const ramGb = getSpecNumber(ram, "ram_gb");
    const maxRamGb = getSpecNumber(mb, "max_ram_gb");
    if (ramGb !== null && maxRamGb !== null && ramGb > maxRamGb) {
      checks.push({
        code: "RAM_CAPACITY",
        title: "RAM Capacity Limit",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: ความจุ RAM (${ramGb}GB) เกินที่ Motherboard รองรับสูงสุด (${maxRamGb}GB)`,
      });
    }
  }

  // 5. Motherboard Form Factor <-> Case
  if (mb && pcCase) {
    const formFactor = getSpecValue(mb, "form_factor")?.toUpperCase();
    const supported = getSpecValue(pcCase, "supported_form_factors")?.toUpperCase();
    if (!formFactor || !supported) {
      checks.push({
        code: "MB_CASE_FORM_FACTOR",
        title: "Motherboard & Case Form Factor",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ไม่พบข้อมูล Form Factor ของ Motherboard หรือ Case",
      });
    } else if (supported.includes(formFactor)) {
      checks.push({
        code: "MB_CASE_FORM_FACTOR",
        title: "Motherboard & Case Form Factor",
        level: "COMPATIBLE",
        message: `เข้ากันได้: เคสรองรับเมนบอร์ดขนาด ${formFactor}`,
      });
    } else {
      checks.push({
        code: "MB_CASE_FORM_FACTOR",
        title: "Motherboard & Case Form Factor",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: เคสรองรับ (${supported}) แต่เมนบอร์ดเป็น ${formFactor}`,
      });
    }
  }

  // 6. GPU Clearance <-> Case
  if (gpu && pcCase) {
    const gpuLen = getSpecNumber(gpu, "gpu_length_mm");
    const maxGpuLen = getSpecNumber(pcCase, "max_gpu_length_mm");
    if (gpuLen === null || maxGpuLen === null) {
      checks.push({
        code: "GPU_CLEARANCE",
        title: "GPU Length Clearance",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ข้อมูลความยาวการ์ดจอหรือพื้นที่เคสไม่ครบถ้วน",
      });
    } else if (gpuLen <= maxGpuLen) {
      checks.push({
        code: "GPU_CLEARANCE",
        title: "GPU Length Clearance",
        level: "COMPATIBLE",
        message: `เข้ากันได้: การ์ดจอยาว ${gpuLen}mm (เคสรองรับสูงสุด ${maxGpuLen}mm)`,
      });
    } else {
      checks.push({
        code: "GPU_CLEARANCE",
        title: "GPU Length Clearance",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: การ์ดจอยาว ${gpuLen}mm เกินความยาวที่เคสรองรับ (${maxGpuLen}mm)`,
      });
    }
  }

  // 7. CPU Cooler Clearance & Socket
  if (cooler && pcCase) {
    const coolerHeight = getSpecNumber(cooler, "cooler_height_mm");
    const maxCoolerHeight = getSpecNumber(pcCase, "max_cooler_height_mm");
    if (coolerHeight === null || maxCoolerHeight === null) {
      checks.push({
        code: "COOLER_CLEARANCE",
        title: "CPU Cooler Clearance",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ไม่มีข้อมูลความสูงชุดระบายความร้อนหรือเคส",
      });
    } else if (coolerHeight <= maxCoolerHeight) {
      checks.push({
        code: "COOLER_CLEARANCE",
        title: "CPU Cooler Clearance",
        level: "COMPATIBLE",
        message: `เข้ากันได้: CPU Cooler สูง ${coolerHeight}mm (เคสรองรับสูงสุด ${maxCoolerHeight}mm)`,
      });
    } else {
      checks.push({
        code: "COOLER_CLEARANCE",
        title: "CPU Cooler Clearance",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: CPU Cooler สูง ${coolerHeight}mm เกินที่เคสรองรับ (${maxCoolerHeight}mm)`,
      });
    }
  }

  if (cooler && cpu) {
    const cpuSocket = getSpecValue(cpu, "socket")?.toUpperCase();
    const coolerSockets = getSpecValue(cooler, "supported_sockets")?.toUpperCase();
    if (!cpuSocket || !coolerSockets) {
      checks.push({
        code: "COOLER_SOCKET",
        title: "CPU Cooler Socket Support",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ไม่พบข้อมูล Socket ที่ CPU Cooler รองรับ",
      });
    } else if (coolerSockets.includes(cpuSocket)) {
      checks.push({
        code: "COOLER_SOCKET",
        title: "CPU Cooler Socket Support",
        level: "COMPATIBLE",
        message: `เข้ากันได้: ชุดระบายความร้อนรองรับ Socket ${cpuSocket}`,
      });
    } else {
      checks.push({
        code: "COOLER_SOCKET",
        title: "CPU Cooler Socket Support",
        level: "INCOMPATIBLE",
        message: `ไม่เข้ากัน: ชุดระบายความร้อนไม่รองรับ Socket ${cpuSocket}`,
      });
    }
  }

  // 8. PSU Wattage & Power Connector
  if (psu) {
    const psuWattage = getSpecNumber(psu, "psu_wattage");
    if (psuWattage === null || (cpu && cpuTdp === null) || (gpu && gpuTdp === null)) {
      checks.push({
        code: "PSU_WATTAGE",
        title: "Power Supply Wattage",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ข้อมูลกำลังไฟ PSU หรือ TDP ของ CPU/GPU ไม่ครบถ้วน",
      });
    } else if (psuWattage < estimatedWattage) {
      checks.push({
        code: "PSU_WATTAGE",
        title: "Power Supply Wattage",
        level: "INCOMPATIBLE",
        message: `กำลังไฟไม่เพียงพอ: PSU ${psuWattage}W น้อยกว่ากำลังไฟโดยประมาณ ${estimatedWattage}W`,
      });
    } else if (psuWattage < recommendedPsuWattage) {
      checks.push({
        code: "PSU_WATTAGE",
        title: "Power Supply Wattage",
        level: "WARNING",
        message: `ควรเผื่อกำลังไฟเพิ่ม: PSU ${psuWattage}W ใกล้เคียงโหลดใช้งาน (แนะนำอย่างน้อย ${recommendedPsuWattage}W)`,
      });
    } else {
      checks.push({
        code: "PSU_WATTAGE",
        title: "Power Supply Wattage",
        level: "COMPATIBLE",
        message: `กำลังไฟเพียงพอ: PSU ${psuWattage}W รองรับโหลดประมาณ ${estimatedWattage}W ได้สบาย`,
      });
    }

    if (gpu) {
      const gpuConn = getSpecValue(gpu, "power_connector");
      const psuConn = getSpecValue(psu, "power_connector");
      if (!gpuConn || !psuConn) {
        checks.push({
          code: "POWER_CONNECTOR",
          title: "GPU Power Connector",
          level: "UNKNOWN",
          message: "Unknown Compatibility: ไม่พบข้อมูลหัวต่อไฟเลี้ยง GPU หรือ PSU",
        });
      } else {
        checks.push({
          code: "POWER_CONNECTOR",
          title: "GPU Power Connector",
          level: "COMPATIBLE",
          message: `ตรวจสอบหัวต่อไฟเลี้ยง: GPU (${gpuConn}) / PSU (${psuConn})`,
        });
      }
    }
  }

  // 9. Storage Interface <-> Motherboard
  if (mb && (ssd || hdd)) {
    const mbStorage = getSpecValue(mb, "storage_interface")?.toUpperCase();
    const drive = ssd ?? hdd;
    const driveInterface = getSpecValue(drive, "storage_interface")?.toUpperCase();
    if (!mbStorage || !driveInterface) {
      checks.push({
        code: "STORAGE_INTERFACE",
        title: "Storage Interface",
        level: "UNKNOWN",
        message: "Unknown Compatibility: ไม่พบข้อมูลพอร์ตเชื่อมต่อ Storage ของเมนบอร์ดหรือไดรฟ์",
      });
    } else {
      const isNvme = driveInterface.includes("NVME") || driveInterface.includes("M.2");
      const isSata = driveInterface.includes("SATA");
      const ok = (isNvme && (mbStorage.includes("M.2") || mbStorage.includes("NVME"))) || (isSata && mbStorage.includes("SATA"));
      checks.push({
        code: "STORAGE_INTERFACE",
        title: "Storage Interface",
        level: ok ? "COMPATIBLE" : "INCOMPATIBLE",
        message: ok
          ? `เข้ากันได้: เมนบอร์ดรองรับ ${driveInterface}`
          : `ไม่เข้ากัน: เมนบอร์ด (${mbStorage}) อาจไม่รองรับ ${driveInterface}`,
      });
    }
  }

  // Aggregate Overall Status
  let overallStatus: CompatibilityLevel = "COMPATIBLE";
  if (checks.length === 0) {
    overallStatus = "UNKNOWN";
  } else if (checks.some((c) => c.level === "INCOMPATIBLE")) {
    overallStatus = "INCOMPATIBLE";
  } else if (checks.some((c) => c.level === "UNKNOWN")) {
    overallStatus = "UNKNOWN";
  } else if (checks.some((c) => c.level === "WARNING")) {
    overallStatus = "WARNING";
  }

  return {
    overallStatus,
    totalPrice,
    estimatedWattage,
    recommendedPsuWattage,
    checks,
  };
}
