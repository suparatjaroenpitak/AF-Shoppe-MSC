import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  AUTH_SECRET: z.string().min(16).optional(),

  // Shopee Affiliate Open API (Server-Only)
  SHOPEE_AFFILIATE_APP_ID: z.string().default(""),
  SHOPEE_AFFILIATE_SECRET: z.string().default(""),
  SHOPEE_AFFILIATE_API_URL: z
    .string()
    .url()
    .default("https://open-api.affiliate.shopee.co.th/graphql"),
  SHOPEE_AFFILIATE_ENABLED: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  SHOPEE_AFFILIATE_MOCK_MODE: z
    .string()
    .transform((v) => v === "true")
    .default("false"),
  SHOPEE_AFFILIATE_RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).max(600).default(30),
  SHOPEE_AFFILIATE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv && process.env.NODE_ENV !== "test") {
    return cachedEnv;
  }
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn("[env] Environment validation warnings:", parsed.error.flatten().fieldErrors);
    cachedEnv = serverEnvSchema.parse({});
    return cachedEnv;
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isShopeeApiConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.SHOPEE_AFFILIATE_ENABLED &&
      env.SHOPEE_AFFILIATE_APP_ID.trim().length > 0 &&
      env.SHOPEE_AFFILIATE_SECRET.trim().length > 0
  );
}
