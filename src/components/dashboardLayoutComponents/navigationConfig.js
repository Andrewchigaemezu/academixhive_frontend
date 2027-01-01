export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ICT_ADMIN: "ICT_ADMIN",
  PRINCIPAL: "PRINCIPAL",
  TEACHER: "TEACHER",
};

/**
 * Modular, role-aware dashboard navigation definition.
 *
 * Integration note:
 * When AuthContext is connected, pass authenticated user roles and backend
 * permission names into `getVisibleNavItems(DASHBOARD_NAV_ITEMS, authUser)`
 * so visibility tracks backend authorization without hardcoding role menus
 * inside Sidebar.jsx.
 *
 * `allowedRoles` and `requiredPermissions` are left intentionally minimal and
 * non-speculative until backend permissions are wired from AuthContext.
 */
export const DASHBOARD_NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    to: "/dashboard",
    end: true,
    icon: "dashboard",
  },
  {
    id: "schools",
    label: "Schools",
    to: "/dashboard/schools",
    icon: "schools",
    allowedRoles: [ROLES.SUPER_ADMIN],
  },
  {
    id: "applications",
    label: "Applications",
    to: "/dashboard/applications",
    icon: "applications",
    allowedRoles: [ROLES.SUPER_ADMIN],
  },
  {
    id: "access-codes",
    label: "Access Codes",
    to: "/dashboard/access-codes",
    icon: "accessCodes",
    allowedRoles: [ROLES.SUPER_ADMIN],
  },
  {
    id: "scratch-cards",
    label: "Scratch Cards",
    to: "/dashboard/scratch-cards",
    icon: "scratchCards",
    allowedRoles: [ROLES.SUPER_ADMIN],
    requiredPermissions: ["print_scratch_cards"],
  },
  {
    id: "staff",
    label: "Staff Management",
    to: "/dashboard/staff",
    icon: "staff",
    requiredPermissions: ["view_users", "manage_users", "create_users"],
  },
  {
    id: "students",
    label: "Student Management",
    to: "/dashboard/students",
    icon: "students",
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.ICT_ADMIN],
    requiredPermissions: [
      "view_students",
      "create_students",
      "edit_students",
      "move_students",
    ],
  },
  {
    id: "my-classes",
    label: "My Classes",
    to: "/dashboard/my-classes",
    icon: "classes",
    allowedRoles: [ROLES.TEACHER],
  },
  {
    id: "teacher-assignments",
    label: "Teacher Assignments",
    to: "/dashboard/teacher-assignments",
    icon: "teachers",
    requiredPermissions: ["assign_form_teachers", "assign_subject_teachers"],
  },
  {
    id: "my-assignments",
    label: "My Assignments",
    to: "/dashboard/my-assignments",
    icon: "myAssignments",
    allowedRoles: [ROLES.TEACHER],
  },
  {
    id: "classes",
    label: "Academic Setup",
    to: "/dashboard/academic",
    icon: "classes",
    requiredPermissions: [
      "manage_academic_sessions",
      "manage_classes",
      "manage_subjects",
    ],
  },
  {
    id: "score-entry",
    label: "Score Entry",
    to: "/dashboard/scores",
    icon: "scores",
    requiredPermissions: [
      "view_score_sheets",
      "enter_scores",
      "view_score_history",
      "manage_score_entry_suspension",
    ],
  },
  {
    id: "result-configuration",
    label: "Result Configuration",
    to: "/dashboard/result-configuration",
    icon: "settings",
    requiredPermissions: [
      "manage_result_settings",
      "manage_psychomotor_skills",
    ],
  },
  {
    id: "attendance",
    label: "Attendance",
    to: "/dashboard/attendance",
    icon: "attendance",
  },
  {
    id: "results",
    label: "Results & Computation",
    to: "/dashboard/results",
    icon: "results",
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.ICT_ADMIN],
    requiredPermissions: [
      "manage_result_computation",
      "view_results",
      "publish_results",
      "unpublish_results",
      "block_result_access",
    ],
  },
  {
    id: "broadsheet",
    label: "Broadsheet",
    to: "/dashboard/broadsheet",
    icon: "broadsheet",
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.ICT_ADMIN],
    requiredPermissions: ["view_broadsheets"],
  },
  {
    id: "mastersheet",
    label: "Master Sheet",
    to: "/dashboard/mastersheet",
    icon: "masterSheet",
    allowedRoles: [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.ICT_ADMIN],
    requiredPermissions: ["view_master_sheets"],
  },
  {
    id: "finance",
    label: "Finance",
    to: "/dashboard/finance",
    icon: "finance",
  },
  {
    id: "settings",
    label: "Settings",
    to: "/dashboard/settings",
    icon: "settings",
  },
];

/**
 * Filters navigation items once authenticated roles/permissions are supplied.
 * Without an authenticated user context, returns the base layout items so the
 * shared shell remains testable before auth integration.
 */
function isItemVisible(item, userRoles, userPermissions) {
  if (Array.isArray(item.allowedRoles) && item.allowedRoles.length > 0) {
    const hasRole = item.allowedRoles.some((role) => userRoles.includes(role));
    if (!hasRole) {
      return false;
    }
  }

  if (
    Array.isArray(item.requiredPermissions) &&
    item.requiredPermissions.length > 0
  ) {
    const hasPermission = item.requiredPermissions.some((perm) =>
      userPermissions.includes(perm)
    );
    if (!hasPermission) {
      return false;
    }
  }

  return true;
}

export function getVisibleNavItems(items = DASHBOARD_NAV_ITEMS, userContext = null) {
  if (!userContext) {
    return items;
  }

  const userRoles = Array.isArray(userContext.roles) ? userContext.roles : [];
  const userPermissions = Array.isArray(userContext.permissions)
    ? userContext.permissions
    : [];

  return items.reduce((acc, item) => {
    if (!isItemVisible(item, userRoles, userPermissions)) {
      return acc;
    }

    if (Array.isArray(item.children) && item.children.length > 0) {
      const visibleChildren = item.children.filter((child) =>
        isItemVisible(child, userRoles, userPermissions)
      );

      if (visibleChildren.length === 0) {
        return acc;
      }

      const canVisitDefaultTo = visibleChildren.some(
        (child) => child.to === item.to
      );

      acc.push({
        ...item,
        to: canVisitDefaultTo ? item.to : visibleChildren[0].to,
        children: visibleChildren,
      });
      return acc;
    }

    acc.push(item);
    return acc;
  }, []);
}
