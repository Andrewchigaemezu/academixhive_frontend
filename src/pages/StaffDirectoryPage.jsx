import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useLocation,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  STAFF_ROLES,
  deactivateStaffMember,
  listStaff,
  reactivateStaffMember,
  resolveStaffAuthContext,
} from "../api/staffApi";
import store from "../app/store";
import StaffDirectory from "../components/StaffManagement/StaffDirectory";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function parseDirectoryFilters(urlString) {
  const url = new URL(urlString);
  const rawRole = (url.searchParams.get("role") || "").trim().toUpperCase();
  const roleFilter = STAFF_ROLES.includes(rawRole) ? rawRole : "";

  const rawActive = (url.searchParams.get("is_active") || "all")
    .trim()
    .toLowerCase();
  const statusFilter =
    rawActive === "true" || rawActive === "false" || rawActive === "all"
      ? rawActive
      : "all";

  return { roleFilter, statusFilter };
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  const { roleFilter, statusFilter } = parseDirectoryFilters(request.url);

  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        loadedSchoolId: null,
        staff: [],
        roleFilter,
        statusFilter,
        errorMessage: "",
      };
    }

    const state = store.getState();
    const authCtx = resolveStaffAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canViewStaff || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        staff: [],
        roleFilter,
        statusFilter,
        errorMessage: "",
      };
    }

    const staffList = await listStaff({
      schoolId: authCtx.isSuperAdmin ? authCtx.targetSchoolId : undefined,
      role: roleFilter,
      isActive: statusFilter,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      staff: Array.isArray(staffList) ? staffList : [],
      roleFilter,
      statusFilter,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        loadedSchoolId: null,
        staff: [],
        roleFilter,
        statusFilter,
        errorMessage: "",
      };
    }

    return {
      loadedSchoolId: null,
      staff: [],
      roleFilter,
      statusFilter,
      errorMessage:
        normalized.message || "Unable to load staff directory right now.",
    };
  }
}

export default function StaffDirectoryPage() {
  const loaderData = useLoaderData() || {};
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveStaffAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const [pendingUserId, setPendingUserId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  const lastLoadedSchoolIdRef = useRef(loaderData.loadedSchoolId ?? null);
  useEffect(() => {
    if (
      authContext.isSuperAdmin &&
      authContext.targetSchoolId !== lastLoadedSchoolIdRef.current
    ) {
      lastLoadedSchoolIdRef.current = authContext.targetSchoolId;
      revalidator.revalidate();
    }
  }, [authContext.isSuperAdmin, authContext.targetSchoolId, revalidator]);

  const roleFilter = loaderData.roleFilter || "";
  const statusFilter = loaderData.statusFilter || "all";

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/staff";
  const isRefreshing = revalidator.state === "loading";

  const displayedFeedback = actionFeedback || location.state?.feedback || null;

  function updateServerFilters(nextRole, nextStatus) {
    setActionFeedback(null);
    const params = new URLSearchParams(searchParams);

    if (nextRole) {
      params.set("role", nextRole);
    } else {
      params.delete("role");
    }

    if (nextStatus && nextStatus !== "all") {
      params.set("is_active", nextStatus);
    } else {
      params.delete("is_active");
    }

    setSearchParams(params);
  }

  async function handleToggleStaffStatus(member) {
    if (!member?.id || pendingUserId !== null) {
      return;
    }

    const isCurrentlyActive = member.is_active !== false;
    setPendingUserId(member.id);
    setActionFeedback(null);

    try {
      const updated = isCurrentlyActive
        ? await deactivateStaffMember(member.id)
        : await reactivateStaffMember(member.id);

      setActionFeedback({
        type: "success",
        title: isCurrentlyActive
          ? "Staff account deactivated"
          : "Staff account reactivated",
        message: isCurrentlyActive
          ? `${updated.full_name} has been deactivated and active teacher assignments were closed.`
          : `${updated.full_name} has been reactivated. Previously closed teacher assignments remain closed and must be reassigned manually if needed.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setActionFeedback({
        type: "error",
        title: isCurrentlyActive
          ? "Failed to deactivate staff account"
          : "Failed to reactivate staff account",
        message:
          normalized.message ||
          "Unable to update staff account status right now.",
      });
    } finally {
      setPendingUserId(null);
    }
  }

  return (
    <StaffDirectory
      authContext={authContext}
      staff={loaderData.staff}
      roleFilter={roleFilter}
      statusFilter={statusFilter}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      pendingUserId={pendingUserId}
      feedback={displayedFeedback}
      onRoleFilterChange={(nextRole) => updateServerFilters(nextRole, statusFilter)}
      onStatusFilterChange={(nextStatus) => updateServerFilters(roleFilter, nextStatus)}
      onClearServerFilters={() => updateServerFilters("", "all")}
      onToggleStaffStatus={handleToggleStaffStatus}
      onRetry={() => {
        setActionFeedback(null);
        revalidator.revalidate();
      }}
    />
  );
}
