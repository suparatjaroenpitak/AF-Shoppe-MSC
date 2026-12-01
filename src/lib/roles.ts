import type { RoleCode } from "@prisma/client";

export const ROLE_HIERARCHY: Record<RoleCode, number> = {
  CUSTOMER: 1,
  EDITOR: 2,
  ADMIN: 3,
};

export function hasRequiredRole(
  userRole: RoleCode | undefined | null,
  allowedRoles: RoleCode[]
): boolean {
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
}
