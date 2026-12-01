import { NextRequest, NextResponse } from "next/server";
import { SyncJobStatus, SyncJobType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole, recordAuditLog } from "@/lib/rbac";
import { isShopeeApiConfigured } from "@/config/env";
import { serializeJson } from "@/lib/serialize";
import { enqueueSyncJob } from "@/workers/queue";

const triggerSyncSchema = z.object({
  jobType: z.nativeEnum(SyncJobType),
  keyword: z.string().max(120).optional(),
  categorySlug: z.string().max(100).optional(),
});

export async function GET() {
  const { errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  const [jobs, recentApiLogs] = await Promise.all([
    prisma.productSyncJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.apiLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return NextResponse.json({
    apiConfigured: isShopeeApiConfigured(),
    jobs: serializeJson(jobs),
    recentApiLogs: serializeJson(recentApiLogs),
  });
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = triggerSyncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid sync job request" }, { status: 400 });
    }

    if (!isShopeeApiConfigured()) {
      return NextResponse.json(
        {
          error:
            "Shopee Affiliate API credentials are not configured (SHOPEE_AFFILIATE_ENABLED=false). Configure API credentials in environment variables or use Manual Import Mode.",
        },
        { status: 400 }
      );
    }

    const syncJob = await prisma.productSyncJob.create({
      data: {
        jobType: parsed.data.jobType,
        status: SyncJobStatus.QUEUED,
        payload: {
          keyword: parsed.data.keyword,
          categorySlug: parsed.data.categorySlug,
        },
        triggeredById: session.user.id,
      },
    });

    const bullJob = await enqueueSyncJob({
      syncJobId: syncJob.id,
      jobType: parsed.data.jobType,
      keyword: parsed.data.keyword,
      categorySlug: parsed.data.categorySlug,
    });

    if (bullJob?.id) {
      await prisma.productSyncJob.update({
        where: { id: syncJob.id },
        data: { bullJobId: String(bullJob.id) },
      });
    }

    await recordAuditLog({
      userId: session.user.id,
      action: "SYNC_JOB_TRIGGERED",
      entityType: "ProductSyncJob",
      entityId: syncJob.id,
      metadata: { jobType: parsed.data.jobType },
    });

    return NextResponse.json({ job: serializeJson(syncJob) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to trigger sync job" },
      { status: 500 }
    );
  }
}
