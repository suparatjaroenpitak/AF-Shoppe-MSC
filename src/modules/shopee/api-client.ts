import { z } from "zod";
import { getServerEnv, isShopeeApiConfigured } from "@/config/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { ShopeeSignatureService } from "./signature.service";

export class ShopeeApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus?: number,
    public readonly retryable = false
  ) {
    super(message);
    this.name = "ShopeeApiError";
  }
}

export interface GraphQLRequestOptions<T> {
  operationName: string;
  query: string;
  variables?: Record<string, unknown>;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  maxRetries?: number;
}

export interface ShopeeApiMockHandler {
  <T>(operationName: string, variables?: Record<string, unknown>): T | null;
}

/**
 * Production GraphQL HTTP client for Shopee Affiliate Open API (Thailand).
 * - Signs every request with SHA256(AppId + Timestamp + Payload + Secret)
 * - Enforces configurable rate limiting
 * - Retries transient 429 / 5xx failures with exponential backoff
 * - Validates every response payload via Zod
 * - Persists non-sensitive telemetry to ApiLog
 * - Never exposes SHOPEE_AFFILIATE_SECRET
 */
export class ShopeeApiClient {
  private readonly mockHandler?: ShopeeApiMockHandler;

  constructor(options?: { mockHandler?: ShopeeApiMockHandler }) {
    this.mockHandler = options?.mockHandler;
  }

  public isLiveEnabled(): boolean {
    return isShopeeApiConfigured();
  }

  public isMockMode(): boolean {
    const env = getServerEnv();
    return env.SHOPEE_AFFILIATE_MOCK_MODE || Boolean(this.mockHandler);
  }

  public async execute<T>(options: GraphQLRequestOptions<T>): Promise<T> {
    const env = getServerEnv();
    const startedAt = Date.now();

    // Mock mode is strictly isolated from production credentials
    if (this.mockHandler) {
      const mocked = this.mockHandler<T>(options.operationName, options.variables);
      if (mocked !== null) {
        return options.schema.parse(mocked);
      }
    }

    if (!this.isLiveEnabled()) {
      throw new ShopeeApiError(
        "Shopee Affiliate Open API is disabled or credentials (SHOPEE_AFFILIATE_APP_ID / SHOPEE_AFFILIATE_SECRET) are not configured. Use Manual Import Mode until API credentials are approved.",
        "API_NOT_CONFIGURED",
        503,
        false
      );
    }

    // Rate limiting
    const rateCheck = await checkRateLimit(
      "shopee-affiliate-api",
      env.SHOPEE_AFFILIATE_RATE_LIMIT_PER_MIN,
      60
    );
    if (!rateCheck.allowed) {
      await this.logApiCall({
        operation: options.operationName,
        endpoint: env.SHOPEE_AFFILIATE_API_URL,
        httpStatus: 429,
        durationMs: Date.now() - startedAt,
        success: false,
        errorCode: "RATE_LIMIT_EXCEEDED",
        errorMessage: "Local Shopee API rate limit reached",
      });
      throw new ShopeeApiError(
        "Shopee Affiliate API rate limit exceeded. Please retry later.",
        "RATE_LIMIT_EXCEEDED",
        429,
        true
      );
    }

    const bodyPayload = JSON.stringify({
      query: options.query,
      ...(options.variables ? { variables: options.variables } : {}),
    });

    const maxRetries = options.maxRetries ?? 3;
    let lastError: ShopeeApiError | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), env.SHOPEE_AFFILIATE_TIMEOUT_MS);

      try {
        const signed = ShopeeSignatureService.sign(
          env.SHOPEE_AFFILIATE_APP_ID,
          env.SHOPEE_AFFILIATE_SECRET,
          bodyPayload
        );

        const response = await fetch(env.SHOPEE_AFFILIATE_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: signed.authorization,
          },
          body: bodyPayload,
          signal: controller.signal,
          cache: "no-store",
        });

        clearTimeout(timeoutId);
        const durationMs = Date.now() - startedAt;

        if (response.status === 429 || response.status >= 500) {
          lastError = new ShopeeApiError(
            `Shopee API HTTP ${response.status}`,
            `HTTP_${response.status}`,
            response.status,
            true
          );
          if (attempt < maxRetries) {
            await this.delay(Math.pow(2, attempt) * 500);
            continue;
          }
          throw lastError;
        }

        const json = (await response.json()) as {
          data?: unknown;
          errors?: Array<{ message: string; extensions?: { code?: number | string } }>;
        };

        if (!response.ok || (json.errors && json.errors.length > 0)) {
          const firstErr = json.errors?.[0];
          const errCode = String(firstErr?.extensions?.code ?? `HTTP_${response.status}`);
          const errMsg = firstErr?.message ?? `Shopee API error (${response.status})`;
          await this.logApiCall({
            operation: options.operationName,
            endpoint: env.SHOPEE_AFFILIATE_API_URL,
            httpStatus: response.status,
            durationMs,
            success: false,
            errorCode: errCode,
            errorMessage: errMsg,
          });
          throw new ShopeeApiError(errMsg, errCode, response.status, false);
        }

        const parsed = options.schema.safeParse(json.data);
        if (!parsed.success) {
          await this.logApiCall({
            operation: options.operationName,
            endpoint: env.SHOPEE_AFFILIATE_API_URL,
            httpStatus: response.status,
            durationMs,
            success: false,
            errorCode: "SCHEMA_VALIDATION_FAILED",
            errorMessage: parsed.error.message,
          });
          throw new ShopeeApiError(
            `Shopee API response failed schema validation: ${parsed.error.message}`,
            "SCHEMA_VALIDATION_FAILED",
            response.status,
            false
          );
        }

        await this.logApiCall({
          operation: options.operationName,
          endpoint: env.SHOPEE_AFFILIATE_API_URL,
          httpStatus: response.status,
          durationMs,
          success: true,
        });

        return parsed.data;
      } catch (err) {
        clearTimeout(timeoutId);
        if (err instanceof ShopeeApiError) {
          lastError = err;
          if (!err.retryable || attempt >= maxRetries) {
            throw err;
          }
        } else if ((err as Error).name === "AbortError") {
          lastError = new ShopeeApiError(
            `Shopee API request timed out after ${env.SHOPEE_AFFILIATE_TIMEOUT_MS}ms`,
            "TIMEOUT",
            504,
            true
          );
          if (attempt >= maxRetries) throw lastError;
        } else {
          lastError = new ShopeeApiError(
            (err as Error).message || "Network error calling Shopee API",
            "NETWORK_ERROR",
            502,
            true
          );
          if (attempt >= maxRetries) throw lastError;
        }
        await this.delay(Math.pow(2, attempt) * 500);
      }
    }

    throw lastError ?? new ShopeeApiError("Unknown Shopee API failure", "UNKNOWN", 500, false);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async logApiCall(params: {
    operation: string;
    endpoint: string;
    httpStatus?: number;
    durationMs: number;
    success: boolean;
    errorCode?: string;
    errorMessage?: string;
  }): Promise<void> {
    if (process.env.NODE_ENV === "test") return;
    try {
      await prisma.apiLog.create({
        data: {
          provider: "SHOPEE_AFFILIATE",
          operation: params.operation,
          endpoint: params.endpoint,
          httpStatus: params.httpStatus,
          durationMs: params.durationMs,
          success: params.success,
          errorCode: params.errorCode,
          errorMessage: params.errorMessage,
        },
      });
    } catch {
      // Telemetry write must not break primary API flow
    }
  }
}
