import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  const format = request.nextUrl.searchParams.get("format");
  const days = Math.min(Math.max(Number(request.nextUrl.searchParams.get("days") || 14), 1), 90);

  const [overview, dailyTrend] = await Promise.all([
    AnalyticsService.getDashboardOverview(),
    AnalyticsService.getDailyTrend(days),
  ]);

  if (format === "csv") {
    const header = "date,siteClicks,conversions,estimatedCommission,approvedCommission";
    const rows = dailyTrend.map(
      (r) => `${r.date},${r.siteClicks},${r.conversions},${r.estimatedCommission},${r.approvedCommission}`
    );
    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="msc-affiliate-analytics-${days}d.csv"`,
      },
    });
  }

  return NextResponse.json({ overview, dailyTrend });
}
