import { Queue } from "bullmq";
import type { SyncJobType } from "@prisma/client";
import { getRedisClient } from "@/lib/redis";

export const SYNC_QUEUE_NAME = "msc-shopee-sync";
export const SYNC_DLQ_NAME = "msc-shopee-sync-dlq";

export interface SyncJobPayload {
  syncJobId?: string;
  jobType: SyncJobType;
  keyword?: string;
  categorySlug?: string;
}

let syncQueueInstance: Queue<SyncJobPayload> | null = null;
let dlqInstance: Queue<SyncJobPayload & { failedReason?: string }> | null = null;

export function getSyncQueue(): Queue<SyncJobPayload> | null {
  const connection = getRedisClient();
  if (!connection) return null;

  if (!syncQueueInstance) {
    syncQueueInstance = new Queue<SyncJobPayload>(SYNC_QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: 200,
        removeOnFail: 500,
      },
    });
  }
  return syncQueueInstance;
}

export function getSyncDlq(): Queue<SyncJobPayload & { failedReason?: string }> | null {
  const connection = getRedisClient();
  if (!connection) return null;

  if (!dlqInstance) {
    dlqInstance = new Queue<SyncJobPayload & { failedReason?: string }>(SYNC_DLQ_NAME, {
      connection,
      defaultJobOptions: {
        removeOnComplete: 500,
      },
    });
  }
  return dlqInstance;
}

export async function enqueueSyncJob(payload: SyncJobPayload) {
  const queue = getSyncQueue();
  if (!queue) return null;

  // Duplicate job prevention via deterministic deduplication key when manual trigger is not unique
  const dedupId = payload.syncJobId
    ? `sync-${payload.syncJobId}`
    : `scheduled-${payload.jobType}-${payload.categorySlug ?? "all"}`;

  return queue.add(payload.jobType, payload, {
    jobId: dedupId,
  });
}

export async function registerRecurringSchedules() {
  const queue = getSyncQueue();
  if (!queue) return;

  const schedules: Array<{ id: string; jobType: SyncJobType; pattern: string }> = [
    {
      id: "cron-featured-price-sync",
      jobType: "FEATURED_PRICE_SYNC",
      pattern: process.env.SYNC_FEATURED_PRICE_CRON || "0 * * * *",
    },
    {
      id: "cron-general-price-sync",
      jobType: "GENERAL_PRICE_SYNC",
      pattern: process.env.SYNC_GENERAL_PRICE_CRON || "0 */6 * * *",
    },
    {
      id: "cron-product-discovery",
      jobType: "PRODUCT_DISCOVERY",
      pattern: process.env.SYNC_DISCOVERY_CRON || "0 3 * * *",
    },
    {
      id: "cron-conversion-report-sync",
      jobType: "CONVERSION_REPORT_SYNC",
      pattern: process.env.SYNC_CONVERSION_CRON || "30 */6 * * *",
    },
  ];

  for (const s of schedules) {
    await queue.upsertJobScheduler(
      s.id,
      { pattern: s.pattern },
      {
        name: s.jobType,
        data: { jobType: s.jobType },
      }
    );
  }
}
