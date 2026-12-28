import { useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  deactivateStaffMember,
  getStaffMember,
  reactivateStaffMember,
  resolveStaffAuthContext,
  updateStaffProfile,
} from "../api/staffApi";
import store from "../app/store";
import StaffProfile from "../components/StaffManagement/StaffProfile";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request, params }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        staffMember: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    const state = store.getState();
    const authCtx = resolveStaffAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canViewStaff) {
      return {
        staffMember: null,
        errorMessage:
          "Your account does not hold permission to view staff profiles.",
        errorStatus: 403,
      };
    }

    const staffMember = await getStaffMember(params.id, {
      signal: request.signal,
    });

    return {
      staffMember,
      errorMessage: "",
      errorStatus: null,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        staffMember: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    return {
      staffMember: null,
      errorMessage:
        normalized.message || "Unable to load this staff profile right now.",
      errorStatus: normalized.status ?? null,
    };
  }
}

export default function StaffProfilePage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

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

  const [isUpdating, setIsUpdating] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const staffMember = loaderData.staffMember || null;
  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname?.startsWith("/dashboard/staff/");
  const isRefreshing = revalidator.state === "loading";

  async function handleUpdateProfile({ full_name, phone }) {
    if (!staffMember?.id || isUpdating) {
      return;
    }

    setIsUpdating(true);
    setUpdateError("");
    setFeedback(null);

    try {
      const updated = await updateStaffProfile(staffMember.id, {
        full_name,
        phone,
      });

      setFeedback({
        type: "success",
        title: "Staff profile updated",
        message: `Updated profile details for ${updated.full_name}.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setUpdateError(
        normalized.message || "Unable to update staff profile right now."
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleToggleStatus(member) {
    if (!member?.id || isTogglingStatus) {
      return false;
    }

    const isCurrentlyActive = member.is_active !== false;
    setIsTogglingStatus(true);
    setFeedback(null);

    try {
      const updated = isCurrentlyActive
        ? await deactivateStaffMember(member.id)
        : await reactivateStaffMember(member.id);

      setFeedback({
        type: "success",
        title: isCurrentlyActive
          ? "Staff account deactivated"
          : "Staff account reactivated",
        message: isCurrentlyActive
          ? `${updated.full_name} has been deactivated and active teacher assignments were closed.`
          : `${updated.full_name} has been reactivated. Previously closed teacher assignments remain closed and are not automatically reopened.`,
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: isCurrentlyActive
          ? "Failed to deactivate staff account"
          : "Failed to reactivate staff account",
        message:
          normalized.message ||
          "Unable to update staff account status right now.",
      });
      return false;
    } finally {
      setIsTogglingStatus(false);
    }
  }

  return (
    <StaffProfile
      authContext={authContext}
      staffMember={staffMember}
      errorMessage={loaderData.errorMessage || ""}
      errorStatus={loaderData.errorStatus ?? null}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      isUpdating={isUpdating}
      isTogglingStatus={isTogglingStatus}
      updateError={updateError}
      feedback={feedback}
      onUpdateProfile={handleUpdateProfile}
      onToggleStatus={handleToggleStatus}
      onRetry={() => {
        setFeedback(null);
        revalidator.revalidate();
      }}
    />
  );
}
