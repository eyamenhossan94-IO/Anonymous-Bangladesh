import type { SystemRole } from "@prisma/client";

export type Permission =
  | "PLACE_APPROVE"
  | "PLACE_REJECT"
  | "CONTENT_MODERATE"
  | "SAFETY_MODERATE"
  | "USER_WARN"
  | "USER_SUSPEND"
  | "USER_BAN"
  | "REPUTATION_REVERSE"
  | "SENSITIVE_REPORT_VIEW"
  | "SENSITIVE_REPORT_UPDATE"
  | "AUDIT_VIEW"
  | "ROLE_MANAGE";

const ROLE_PERMISSIONS: Record<SystemRole, Permission[]> = {
  MEMBER: [],
  PLACE_REVIEWER: ["PLACE_APPROVE", "PLACE_REJECT"],
  CONTENT_MODERATOR: ["CONTENT_MODERATE", "USER_WARN"],
  SAFETY_MODERATOR: ["SAFETY_MODERATE"],
  SENSITIVE_REPORT_HANDLER: ["SENSITIVE_REPORT_VIEW", "SENSITIVE_REPORT_UPDATE"],
  ADMIN: [
    "PLACE_APPROVE",
    "PLACE_REJECT",
    "CONTENT_MODERATE",
    "SAFETY_MODERATE",
    "USER_WARN",
    "USER_SUSPEND",
    "REPUTATION_REVERSE",
    "AUDIT_VIEW"
  ],
  SUPER_ADMIN: [
    "PLACE_APPROVE",
    "PLACE_REJECT",
    "CONTENT_MODERATE",
    "SAFETY_MODERATE",
    "USER_WARN",
    "USER_SUSPEND",
    "USER_BAN",
    "REPUTATION_REVERSE",
    "SENSITIVE_REPORT_VIEW",
    "SENSITIVE_REPORT_UPDATE",
    "AUDIT_VIEW",
    "ROLE_MANAGE"
  ]
};

export function hasPermission(role: SystemRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function isStaffRole(role: SystemRole): boolean {
  return role !== "MEMBER";
}

export function getPermissionsForRole(role: SystemRole): Permission[] {
  return [...(ROLE_PERMISSIONS[role] ?? [])];
}
