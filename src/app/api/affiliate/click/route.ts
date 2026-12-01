import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sha256Hash } from "@/lib/serialize";
import { clickTrackSchema } from "@/validators/schemas";

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ua = request.headers.get("user-agent") || "unknown";

    const rl = await checkRateLimit(`click:${sha256Hash(ip).slice(0, 16)}`, 60, 60);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const parsed = clickTrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid click payload" }, { status: 400 });
    }

    const click = await prisma.affiliateClick.create({
      data: {
        productId: parsed.data.productId,
        affiliateLinkId: parsed.data.affiliateLinkId ?? null,
        campaignId: parsed.data.campaignId ?? null,
        subId: parsed.data.subId ?? null,
        sourcePage: parsed.data.sourcePage ?? null,
        referrer: request.headers.get("referer")?.slice(0, 255) ?? null,
        userAgentHash: sha256Hash(ua).slice(0, 32),
        sessionHash: sha256Hash(`${ip}:${ua}`).slice(0, 32),
      },
    });

    return NextResponse.json({ recorded: true, clickId: click.id }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/affiliate/click]", err);
    return NextResponse.json({ error: "Failed to record click" }, { status: 500 });
  }
}
