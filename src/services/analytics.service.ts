import { ConversionStatus, SyncJobStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumberOrNull } from "@/lib/serialize";
import { isShopeeApiConfigured } from "@/config/env";

export class AnalyticsService {
  /**
   * Computes authentic Admin Dashboard KPIs strictly from recorded DB events
   * and imported/synced Shopee conversion reports.
   * NEVER estimates revenue from clicks alone.
   */
  static async getDashboardOverview() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalProducts,
      totalCategories,
      totalAffiliateLinks,
      activeAffiliateLinks,
      clicksToday,
      clicksThisMonth,
      totalClicks,
      totalConversions,
      commissionSums,
      failedJobsCount,
      lastSyncJob,
      topClickedGrouped,
    ] = await Promise.all([
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.category.count({ where: { isActive: true } }),
      prisma.affiliateLink.count(),
      prisma.affiliateLink.count({ where: { isVerified: true, status: "ACTIVE" } }),
      prisma.affiliateClick.count({ where: { clickedAt: { gte: startOfToday } } }),
      prisma.affiliateClick.count({ where: { clickedAt: { gte: startOfMonth } } }),
      prisma.affiliateClick.count(),
      prisma.conversion.count(),
      prisma.commission.groupBy({
        by: ["status"],
        _sum: { amount: true },
        _count: true,
      }),
      prisma.productSyncJob.count({ where: { status: SyncJobStatus.FAILED } }),
      prisma.productSyncJob.findFirst({
        where: { status: SyncJobStatus.COMPLETED },
        orderBy: { completedAt: "desc" },
      }),
      prisma.affiliateClick.groupBy({
        by: ["productId"],
        _count: { productId: true },
        orderBy: { _count: { productId: "desc" } },
        take: 10,
      }),
    ]);

    const commissionByStatus: Record<ConversionStatus, { amount: number; count: number }> = {
      PENDING: { amount: 0, count: 0 },
      APPROVED: { amount: 0, count: 0 },
      REJECTED: { amount: 0, count: 0 },
      PAID: { amount: 0, count: 0 },
    };

    for (const row of commissionSums) {
      commissionByStatus[row.status] = {
        amount: toNumberOrNull(row._sum.amount) ?? 0,
        count: row._count,
      };
    }

    const estimatedCommission =
      commissionByStatus.PENDING.amount +
      commissionByStatus.APPROVED.amount +
      commissionByStatus.PAID.amount;

    const conversionRate =
      totalClicks > 0 ? Number(((totalConversions / totalClicks) * 100).toFixed(2)) : 0;

    // Fetch top clicked product names
    const topProductIds = topClickedGrouped.map((g) => g.productId);
    const topProductsRaw = topProductIds.length
      ? await prisma.product.findMany({
          where: { id: { in: topProductIds } },
          select: { id: true, name: true, slug: true, price: true },
        })
      : [];
    const productLookup = new Map(topProductsRaw.map((p) => [p.id, p]));

    const topProducts = topClickedGrouped.map((g) => {
      const p = productLookup.get(g.productId);
      return {
        productId: g.productId,
        name: p?.name ?? "Unknown Product",
        slug: p?.slug ?? "",
        price: toNumberOrNull(p?.price),
        clicks: g._count.productId,
      };
    });

    return {
      totalProducts,
      totalCategories,
      totalAffiliateLinks,
      activeAffiliateLinks,
      clicksToday,
      clicksThisMonth,
      totalClicks,
      totalConversions,
      conversionRate,
      estimatedCommission,
      pendingCommission: commissionByStatus.PENDING.amount,
      approvedCommission: commissionByStatus.APPROVED.amount,
      rejectedCommission: commissionByStatus.REJECTED.amount,
      paidCommission: commissionByStatus.PAID.amount,
      commissionCounts: {
        pending: commissionByStatus.PENDING.count,
        approved: commissionByStatus.APPROVED.count,
        rejected: commissionByStatus.REJECTED.count,
        paid: commissionByStatus.PAID.count,
      },
      apiStatus: isShopeeApiConfigured() ? "CONFIGURED" : "MANUAL_MODE",
      lastSynchronization: lastSyncJob?.completedAt?.toISOString() ?? null,
      failedJobsCount,
      topProducts,
    };
  }

  static async getDailyTrend(days = 14) {
    const start = new Date();
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    const [clicks, conversions] = await Promise.all([
      prisma.affiliateClick.findMany({
        where: { clickedAt: { gte: start } },
        select: { clickedAt: true },
      }),
      prisma.conversion.findMany({
        where: { purchasedAt: { gte: start } },
        select: { purchasedAt: true, estimatedCommission: true, status: true },
      }),
    ]);

    const buckets = new Map<
      string,
      { date: string; siteClicks: number; conversions: number; estimatedCommission: number; approvedCommission: number }
    >();

    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        date: key,
        siteClicks: 0,
        conversions: 0,
        estimatedCommission: 0,
        approvedCommission: 0,
      });
    }

    for (const c of clicks) {
      const key = c.clickedAt.toISOString().slice(0, 10);
      const b = buckets.get(key);
      if (b) b.siteClicks += 1;
    }

    for (const conv of conversions) {
      const key = conv.purchasedAt.toISOString().slice(0, 10);
      const b = buckets.get(key);
      if (b) {
        b.conversions += 1;
        const amt = toNumberOrNull(conv.estimatedCommission) ?? 0;
        if (conv.status !== ConversionStatus.REJECTED) {
          b.estimatedCommission = Number((b.estimatedCommission + amt).toFixed(2));
        }
        if (conv.status === ConversionStatus.APPROVED || conv.status === ConversionStatus.PAID) {
          b.approvedCommission = Number((b.approvedCommission + amt).toFixed(2));
        }
      }
    }

    return Array.from(buckets.values());
  }
}
