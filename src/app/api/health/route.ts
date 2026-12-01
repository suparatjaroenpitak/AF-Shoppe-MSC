import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRedisClient } from "@/lib/redis";
import { isShopeeApiConfigured } from "@/config/env";

export async function GET() {
  let dbStatus: "ok" | "error" = "ok";
  let redisStatus: "ok" | "unavailable" = "unavailable";

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = "error";
  }

  try {
    const redis = getRedisClient();
    if (redis) {
      const pong = await redis.ping();
      if (pong === "PONG") redisStatus = "ok";
    }
  } catch {
    redisStatus = "unavailable";
  }

  const healthy = dbStatus === "ok";
  return NextResponse.json(
    {
      status: healthy ? "healthy" : "degraded",
      timestamp: new Date().toISOString(),
      services: {
        database: dbStatus,
        redis: redisStatus,
        shopeeAffiliateApi: isShopeeApiConfigured() ? "configured" : "manual_mode",
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
