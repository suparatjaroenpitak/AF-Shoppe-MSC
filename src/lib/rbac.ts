import type { RoleCode, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sha256Hash } from "@/lib/serialize";
import { hasRequiredRole, ROLE_HIERARCHY } from "@/lib/roles";

export { hasRequiredRole, ROLE_HIERARCHY };

export async function requireApiRole(allowedRoles: RoleCode[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (!hasRequiredRole(session.user.roleCode, allowedRoles)) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: "Insufficient permissions" }, { status: 403 }),
    };
  }
  return { session, errorResponse: null };
}

export async function recordAuditLog(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata,
        ipHash: params.ipAddress ? sha256Hash(params.ipAddress).slice(0, 32) : null,
      },
    });
  } catch (err) {
    console.error("[auditLog] Failed to persist audit log:", err);
  }
}
