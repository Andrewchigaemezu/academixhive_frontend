import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  fetchIctAdminDashboardData,
  normalizeUserPermissionsList,
  resolvePrimaryDashboardRole,
} from "../api/dashboardApi";
import store from "../app/store";
import IctAdminOverview from "../components/IctAdminOverview/IctAdminOverview";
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
        isIctAdmin: false,
        roleDashboardData: null,
      };
    }

    const state = store.getState();
    const reduxRoles = selectUserRoles(state);
    const reduxPermissions = selectUserPermissions(state);
    const isIctAdmin =
      resolvePrimaryDashboardRole(user, reduxRoles) === "ICT_ADMIN";

    if (!isIctAdmin) {
      return {
        isIctAdmin: false,
        roleDashboardData: null,
      };
    }

    const permissions = normalizeUserPermissionsList(user, reduxPermissions);
    const roleDashboardData = await fetchIctAdminDashboardData({
      user,
      permissions,
      signal: request.signal,
    });

    return {
      isIctAdmin: true,
      roleDashboardData,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isIctAdmin: true,
        roleDashboardData: null,
      };
    }

    return {
      isIctAdmin: true,
      roleDashboardData: {
        errorMessage:
          normalized.message ||
          "Unable to load the ICT Admin overview right now.",
      },
    };
  }
}

export default function IctAdminOverviewPage() {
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
    <IctAdminOverview
      user={user}
      permissions={permissions}
      dashboardData={loaderData.roleDashboardData || null}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onRetry={handleRetry}
    />
  );
}
