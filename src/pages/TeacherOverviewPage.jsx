import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  fetchTeacherDashboardData,
  normalizeUserPermissionsList,
  resolvePrimaryDashboardRole,
} from "../api/dashboardApi";
import store from "../app/store";
import TeacherOverview from "../components/TeacherOverview/TeacherOverview";
import {
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isTeacher: false,
        roleDashboardData: null,
      };
    }

    const state = store.getState();
    const reduxRoles = selectUserRoles(state);
    const isTeacher =
      resolvePrimaryDashboardRole(user, reduxRoles) === "TEACHER";

    if (!isTeacher) {
      return {
        isTeacher: false,
        roleDashboardData: null,
      };
    }

    const roleDashboardData = await fetchTeacherDashboardData({
      user,
      signal: request.signal,
    });

    return {
      isTeacher: true,
      roleDashboardData,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isTeacher: true,
        roleDashboardData: null,
      };
    }

    return {
      isTeacher: true,
      roleDashboardData: {
        errorMessage:
          normalized.message ||
          "Unable to load the Teacher overview right now.",
      },
    };
  }
}

export default function TeacherOverviewPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const reduxRoles = useSelector(selectUserRoles);
  const reduxPermissions = useSelector(selectUserPermissions);

  const permissions = normalizeUserPermissionsList(user, reduxPermissions);
  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard";
  const isRefreshing = revalidator.state === "loading";

  function handleRetry() {
    revalidator.revalidate();
  }

  resolvePrimaryDashboardRole(user, reduxRoles);

  return (
    <TeacherOverview
      user={user}
      permissions={permissions}
      dashboardData={loaderData.roleDashboardData || null}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onRetry={handleRetry}
    />
  );
}
