import apiClient from "./apiClient";

export const STAFF_ROLES = ["PRINCIPAL", "ICT_ADMIN", "TEACHER"];

export const STAFF_ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  PRINCIPAL: "Principal",
  ICT_ADMIN: "ICT Admin",
  TEACHER: "Teacher",
};

export const PROVISIONING_MATRIX = {
  SUPER_ADMIN: ["PRINCIPAL", "ICT_ADMIN", "TEACHER"],
  PRINCIPAL: ["ICT_ADMIN", "TEACHER"],
  ICT_ADMIN: ["TEACHER"],
  TEACHER: [],
};

export const MANAGEMENT_MATRIX = {
  SUPER_ADMIN: ["PRINCIPAL", "ICT_ADMIN", "TEACHER"],
  PRINCIPAL: ["ICT_ADMIN", "TEACHER"],
  ICT_ADMIN: ["TEACHER"],
  TEACHER: [],
};

/**
 * GET /api/users
 * Lists staff accounts visible to the authenticated user.
 * Supported query parameters ONLY: school_id, role, is_active ('true' | 'false' | 'all').
 */
export async function listStaff({
  schoolId = null,
  role = "",
  isActive = "all",
  signal,
} = {}) {
  const params = {};

  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  if (typeof role === "string" && role.trim()) {
    const normalized = role.trim().toUpperCase();
    if (STAFF_ROLES.includes(normalized)) {
      params.role = normalized;
    }
  }

  if (isActive === true || isActive === "true") {
    params.is_active = "true";
  } else if (isActive === false || isActive === "false") {
    params.is_active = "false";
  } else if (isActive === "all" || isActive === null) {
    params.is_active = "all";
  }

  const response = await apiClient.get("/api/users", {
    params,
    signal,
  });

  return Array.isArray(response.data) ? response.data : [];
}

/**
 * GET /api/users/<id>
 * Retrieves a single staff member's details.
 * Note: Backend enforces tenant and caller authorization (including SUPER_ADMIN limitations).
 */
export async function getStaffMember(userId, { signal } = {}) {
  const response = await apiClient.get(`/api/users/${userId}`, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/users
 * Provisions a new staff account within the authorized role matrix and school scope.
 */
export async function provisionStaff(
  { role, full_name, email, password, phone, school_id },
  { signal } = {}
) {
  const payload = {
    role,
    full_name,
    email,
    password,
  };

  if (typeof phone === "string" && phone.trim()) {
    payload.phone = phone.trim();
  }

  if (
    school_id !== null &&
    school_id !== undefined &&
    Number.isInteger(Number(school_id)) &&
    Number(school_id) > 0
  ) {
    payload.school_id = Number(school_id);
  }

  const response = await apiClient.post("/api/users", payload, {
    signal,
  });
  return response.data;
}

/**
 * PATCH /api/users/<id>
 * Updates supported profile fields ONLY: full_name and phone.
 */
export async function updateStaffProfile(
  userId,
  { full_name, phone },
  { signal } = {}
) {
  const payload = {};

  if (full_name !== undefined) {
    payload.full_name = full_name;
  }

  if (phone !== undefined) {
    payload.phone = typeof phone === "string" ? phone.trim() : phone;
  }

  const response = await apiClient.patch(`/api/users/${userId}`, payload, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/users/<id>/deactivate
 * Deactivates a staff account and atomically closes their active teacher assignments.
 */
export async function deactivateStaffMember(userId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/users/${userId}/deactivate`,
    {},
    { signal }
  );
  return response.data;
}

/**
 * POST /api/users/<id>/reactivate
 * Reactivates a deactivated staff account without reopening previously closed teacher assignments.
 */
export async function reactivateStaffMember(userId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/users/${userId}/reactivate`,
    {},
    { signal }
  );
  return response.data;
}

// =============================================================================
// Staff Permission & Role Helpers
// =============================================================================

export function formatStaffRoleLabel(role) {
  if (!role || typeof role !== "string") {
    return "Staff";
  }
  return STAFF_ROLE_LABELS[role.trim().toUpperCase()] || role;
}

export function resolveStaffAuthContext(
  user,
  roles = [],
  permissions = [],
  activeSchool = null
) {
  const safeRoles =
    Array.isArray(roles) && roles.length > 0
      ? roles
      : Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : user?.role
          ? [user.role]
          : [];

  const safePermissions =
    Array.isArray(permissions) && permissions.length > 0
      ? permissions
      : Array.isArray(user?.permissions)
        ? user.permissions
        : [];

  const isSuperAdmin =
    safeRoles.includes("SUPER_ADMIN") &&
    (user?.school_id === null || user?.school_id === undefined);

  const canViewStaff =
    safePermissions.includes("view_users") ||
    safePermissions.includes("manage_users");
  const canCreateStaff = safePermissions.includes("create_users");
  const canManageStaff = safePermissions.includes("manage_users");

  const targetSchool = isSuperAdmin
    ? activeSchool
    : user?.school ||
      (user?.school_id
        ? { id: user.school_id, name: "My School" }
        : null);

  const targetSchoolId = targetSchool?.id ?? null;

  return {
    userId: user?.id ?? null,
    roles: safeRoles,
    permissions: safePermissions,
    isSuperAdmin,
    canViewStaff,
    canCreateStaff,
    canManageStaff,
    canAccessStaffModule: canViewStaff || canCreateStaff || canManageStaff,
    targetSchool,
    targetSchoolId,
  };
}

export function getAllowedProvisionRoles(authContext) {
  if (!authContext?.canCreateStaff) {
    return [];
  }

  if (authContext.isSuperAdmin) {
    return [...PROVISIONING_MATRIX.SUPER_ADMIN];
  }

  const allowed = new Set();
  for (const callerRole of authContext.roles || []) {
    const permitted = PROVISIONING_MATRIX[callerRole] || [];
    for (const targetRole of permitted) {
      if (STAFF_ROLES.includes(targetRole)) {
        allowed.add(targetRole);
      }
    }
  }

  return STAFF_ROLES.filter((role) => allowed.has(role));
}

export function getTargetStaffRoles(targetUser) {
  if (!targetUser) {
    return [];
  }
  const roleList = Array.isArray(targetUser.roles)
    ? targetUser.roles
    : targetUser.role
      ? [targetUser.role]
      : [];

  return roleList.filter((r) => typeof r === "string" && r.trim());
}

/**
 * Mirrors backend directional authority rules for UI visibility.
 * Backend remains authoritative on all requests.
 */
export function canManageTargetStaff(authContext, targetUser) {
  if (!authContext?.canManageStaff || !targetUser) {
    return false;
  }

  if (
    authContext.userId &&
    targetUser.id &&
    authContext.userId === targetUser.id
  ) {
    return false;
  }

  const targetRoles = getTargetStaffRoles(targetUser);
  if (targetRoles.length === 0 || targetRoles.includes("SUPER_ADMIN")) {
    return false;
  }

  if (targetRoles.includes("PRINCIPAL") && !authContext.isSuperAdmin) {
    return false;
  }

  const permitted = new Set();
  if (authContext.isSuperAdmin) {
    for (const r of MANAGEMENT_MATRIX.SUPER_ADMIN) {
      permitted.add(r);
    }
  } else {
    for (const callerRole of authContext.roles || []) {
      for (const r of MANAGEMENT_MATRIX[callerRole] || []) {
        permitted.add(r);
      }
    }
  }

  return targetRoles.every((role) => permitted.has(role));
}
