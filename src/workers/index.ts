import { Worker, type Job } from "bullmq";
import { SyncJobStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRedisClient } from "@/lib/redis";
import { isShopeeApiConfigured } from "@/config/env";
import { ShopeeSyncService } from "@/modules/shopee/sync.service";
import { ShopeeConversionService } from "@/modules/shopee/conversion.service";
import {
  SYNC_QUEUE_NAME,
  getSyncDlq,
  registerRecurringSchedules,
  type SyncJobPayload,
} from "./queue";

async function acquireDistributedLock(lockKey: string, ttlSeconds = 300): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis) return true;
  const res = await redis.set(`lock:${lockKey}`, String(Date.now()), "EX", ttlSeconds, "NX");
  return res === "OK";
}

async function releaseDistributedLock(lockKey: string): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  await redis.del(`lock:${lockKey}`);
}

async function processSyncJob(job: Job<SyncJobPayload>) {
  const { syncJobId, jobType, keyword, categorySlug } = job.data;
  const lockKey = `worker:${jobType}:${categorySlug ?? "default"}`;

  const acquired = await acquireDistributedLock(lockKey, 600);
  if (!acquired) {
    console.log(`[worker] Skipping duplicate locked job ${lockKey}`);
    return { skipped: true, reason: "LOCKED" };
  }

  try {
    if (syncJobId) {
      await prisma.productSyncJob.update({
        where: { id: syncJobId },
        data: { status: SyncJobStatus.RUNNING, startedAt: new Date() },
      });
    }

    if (!isShopeeApiConfigured()) {
      const msg = "Shopee Affiliate API is disabled (Manual Mode active). Skipping live API call.";
      if (syncJobId) {
        await prisma.productSyncJob.update({
          where: { id: syncJobId },
          data: {
            status: SyncJobStatus.COMPLETED,
            completedAt: new Date(),
            resultSummary: { skipped: true, message: msg },
          },
        });
      }
      return { skipped: true, message: msg };
    }

    const syncService = new ShopeeSyncService();
    const conversionService = new ShopeeConversionService();
    let resultSummary: Record<string, unknown> = {};

    switch (jobType) {
      case "PRODUCT_DISCOVERY":
      case "FEATURED_PRICE_SYNC":
      case "GENERAL_PRICE_SYNC":
      case "PROMOTION_SYNC":
      case "AVAILABILITY_SYNC": {
        const res = await syncService.syncProductsByKeyword({
          keyword: keyword || "computer",
          categorySlug: categorySlug || "it-accessories",
          maxPages: 2,
          limit: 20,
        });
        resultSummary = res;
        await job.updateProgress(100);
        break;
      }

      case "CONVERSION_REPORT_SYNC":
      case "COMMISSION_SYNC": {
        const endSec = Math.floor(Date.now() / 1000);
        const startSec = endSec - 60 * 60 * 24 * 7; // last 7 days
        const res = await conversionService.syncConversionsFromApi(startSec, endSec);
        resultSummary = res;
        await job.updateProgress(100);
        break;
      }

      case "PRICE_HISTORY_SNAPSHOT": {
        const products = await prisma.product.findMany({
          where: { isActive: true, deletedAt: null, price: { not: null } },
          select: { id: true, price: true, priceMin: true, priceMax: true },
          take: 5000,
        });
        if (products.length > 0) {
          await prisma.priceHistory.createMany({
            data: products
              .filter((p) => p.price !== null)
              .map((p) => ({
                productId: p.id,
                price: p.price!,
                priceMin: p.priceMin,
                priceMax: p.priceMax,
              })),
          });
        }
        resultSummary = { snapshotsRecorded: products.length };
        await job.updateProgress(100);
        break;
      }

      default:
        resultSummary = { message: `No handler for ${jobType}` };
    }

    if (syncJobId) {
      await prisma.productSyncJob.update({
        where: { id: syncJobId },
        data: {
          status: SyncJobStatus.COMPLETED,
          progress: 100,
          completedAt: new Date(),
          resultSummary: JSON.parse(JSON.stringify(resultSummary)),
        },
      });
    }

    return resultSummary;
  } catch (err) {
    const errorMessage = (err as Error).message || "Unknown worker error";
    if (syncJobId) {
      await prisma.productSyncJob.update({
        where: { id: syncJobId },
        data: {
          status: SyncJobStatus.FAILED,
          errorMessage,
          completedAt: new Date(),
        },
      });
    }
    throw err;
  } finally {
    await releaseDistributedLock(lockKey);
  }
}

async function startWorker() {
  const connection = getRedisClient();
  if (!connection) {
    console.error("[worker] Redis connection is required to run BullMQ worker.");
    process.exit(1);
  }

  await registerRecurringSchedules();

  const worker = new Worker<SyncJobPayload>(SYNC_QUEUE_NAME, processSyncJob, {
    connection,
    concurrency: 2,
  });

  worker.on("completed", (job) => {
    console.log(`[worker] Job ${job.id} (${job.name}) completed.`);
  });

  worker.on("failed", async (job, err) => {
    console.error(`[worker] Job ${job?.id} (${job?.name}) failed:`, err.message);
    if (job && job.attemptsMade >= (job.opts.attempts ?? 3)) {
      const dlq = getSyncDlq();
      if (dlq) {
        await dlq.add(job.name, {
          ...job.data,
          failedReason: err.message,
        });
      }
    }
  });

  console.log("[worker] MSC Computer Store BullMQ worker started.");
}

if (require.main === module) {
  startWorker().catch((err) => {
    console.error("[worker] Fatal startup error:", err);
    process.exit(1);
  });
}
