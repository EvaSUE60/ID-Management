/**
 * System access levels and the permissions each one grants.
 *
 * This is deliberately separate from the `roles` catalog (Campus Staff,
 * Regional Coordinator, ...), which is an admin-managed list of *job* roles
 * used on the ID card. Access levels control what a user may do in the system
 * and are fixed in code so that permissions can never be widened from the
 * admin portal.
 */

export const ACCESS_LEVELS = [
  "superadmin",
  "admin_hr",
  "staff",
  "verifier",
] as const;

export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export const PERMISSIONS = {
  REGION_READ: "region:read",
  REGION_WRITE: "region:write",

  ROLE_READ: "role:read",
  ROLE_WRITE: "role:write",

  STAFF_READ: "staff:read",
  STAFF_CREATE: "staff:create",
  STAFF_UPDATE: "staff:update",
  STAFF_DEACTIVATE: "staff:deactivate",
  /** Read/update only the caller's own staff record. */
  STAFF_READ_SELF: "staff:read:self",
  STAFF_UPDATE_SELF: "staff:update:self",

  IDCARD_READ: "idcard:read",
  IDCARD_READ_SELF: "idcard:read:self",
  IDCARD_ISSUE: "idcard:issue",
  IDCARD_RENEW: "idcard:renew",
  IDCARD_REVOKE: "idcard:revoke",

  VERIFY_SCAN: "verify:scan",

  REPORT_READ: "report:read",
  AUDIT_READ: "audit:read",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const ALL_PERMISSIONS = Object.values(PERMISSIONS) as Permission[];

/**
 * Section 4 of the design document: Stakeholders & User Roles.
 * Superadmin and Admin (HR) both have organization-wide visibility — HR
 * administration is centralized rather than region-scoped.
 */
const PERMISSIONS_BY_ACCESS_LEVEL: Record<AccessLevel, readonly Permission[]> = {
  superadmin: ALL_PERMISSIONS,

  admin_hr: [
    PERMISSIONS.REGION_READ,
    PERMISSIONS.ROLE_READ,
    PERMISSIONS.STAFF_READ,
    PERMISSIONS.STAFF_CREATE,
    PERMISSIONS.STAFF_UPDATE,
    PERMISSIONS.STAFF_DEACTIVATE,
    PERMISSIONS.STAFF_READ_SELF,
    PERMISSIONS.STAFF_UPDATE_SELF,
    PERMISSIONS.IDCARD_READ,
    PERMISSIONS.IDCARD_READ_SELF,
    PERMISSIONS.IDCARD_ISSUE,
    PERMISSIONS.IDCARD_RENEW,
    PERMISSIONS.IDCARD_REVOKE,
    PERMISSIONS.VERIFY_SCAN,
    PERMISSIONS.REPORT_READ,
  ],

  staff: [
    PERMISSIONS.REGION_READ,
    PERMISSIONS.ROLE_READ,
    PERMISSIONS.STAFF_READ_SELF,
    PERMISSIONS.STAFF_UPDATE_SELF,
    PERMISSIONS.IDCARD_READ_SELF,
  ],

  verifier: [
    PERMISSIONS.REGION_READ,
    PERMISSIONS.ROLE_READ,
    PERMISSIONS.VERIFY_SCAN,
  ],
};

export function permissionsFor(accessLevel: AccessLevel): readonly Permission[] {
  return PERMISSIONS_BY_ACCESS_LEVEL[accessLevel] ?? [];
}

export function hasPermission(
  accessLevel: AccessLevel,
  permission: Permission
): boolean {
  return permissionsFor(accessLevel).includes(permission);
}

export function isAccessLevel(value: unknown): value is AccessLevel {
  return (
    typeof value === "string" &&
    (ACCESS_LEVELS as readonly string[]).includes(value)
  );
}
