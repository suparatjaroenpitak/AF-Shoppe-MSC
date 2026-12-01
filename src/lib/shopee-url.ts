import { ALLOWED_SHOPEE_DOMAINS, SHOPEE_SUB_ID_LIMITS } from "@/config/constants";

export interface ParsedShopeeUrl {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  shopId?: string;
  itemId?: string;
  isShortLink?: boolean;
  error?: string;
}

/**
 * Validates that a URL belongs strictly to the official Shopee Thailand / Affiliate domain allowlist.
 * Prevents SSRF, JavaScript URI injection, and Open Redirect attacks.
 */
export function validateShopeeUrl(rawUrl: string): ParsedShopeeUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: "URL is required" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Only HTTPS Shopee URLs are permitted" };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: "Credentials in URL are not allowed" };
  }

  const hostname = parsed.hostname.toLowerCase();
  const isAllowed = (ALLOWED_SHOPEE_DOMAINS as readonly string[]).includes(hostname);
  if (!isAllowed) {
    return {
      valid: false,
      error: `Domain "${hostname}" is not in the official Shopee Thailand allowlist`,
    };
  }

  const isShortLink = hostname === "s.shopee.co.th" || hostname === "shope.ee" || hostname === "shp.ee";

  // Extract Shop ID and Item ID from standard Shopee URL patterns:
  // Pattern 1: /product/{shopId}/{itemId}
  // Pattern 2: /{slug}-i.{shopId}.{itemId}
  // Pattern 3: /universal-link/product/{shopId}/{itemId}
  let shopId: string | undefined;
  let itemId: string | undefined;

  const pathMatchProduct = parsed.pathname.match(/\/product\/(\d+)\/(\d+)/);
  if (pathMatchProduct) {
    shopId = pathMatchProduct[1];
    itemId = pathMatchProduct[2];
  } else {
    const pathMatchSlug = parsed.pathname.match(/-i\.(\d+)\.(\d+)/);
    if (pathMatchSlug) {
      shopId = pathMatchSlug[1];
      itemId = pathMatchSlug[2];
    }
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    hostname,
    shopId,
    itemId,
    isShortLink,
  };
}

/**
 * Sanitizes and validates Sub IDs according to Shopee Affiliate Open API constraints.
 * Maximum 5 subIds, each up to 50 chars matching /^[a-zA-Z0-9_-]+$/.
 */
export function validateSubIds(subIds: string[]): {
  valid: boolean;
  sanitized: string[];
  error?: string;
} {
  const cleaned = subIds
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (cleaned.length > SHOPEE_SUB_ID_LIMITS.maxCount) {
    return {
      valid: false,
      sanitized: [],
      error: `At most ${SHOPEE_SUB_ID_LIMITS.maxCount} Sub IDs are allowed by Shopee Affiliate API`,
    };
  }

  for (const id of cleaned) {
    if (id.length > SHOPEE_SUB_ID_LIMITS.maxLength) {
      return {
        valid: false,
        sanitized: [],
        error: `Sub ID "${id}" exceeds maximum length of ${SHOPEE_SUB_ID_LIMITS.maxLength} characters`,
      };
    }
    if (!SHOPEE_SUB_ID_LIMITS.pattern.test(id)) {
      return {
        valid: false,
        sanitized: [],
        error: `Sub ID "${id}" contains invalid characters (allowed: a-z, A-Z, 0-9, _, -)`,
      };
    }
  }

  return { valid: true, sanitized: cleaned };
}
