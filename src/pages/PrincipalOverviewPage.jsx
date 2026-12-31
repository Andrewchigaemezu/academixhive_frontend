import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  fetchPrincipalDashboardData,
  normalizeUserPermissionsList,
  resolvePrimaryDashboardRole,
} from "../api/dashboardApi";
import store from "../app/store";
import PrincipalOverview from "../components/PrincipalOverview/PrincipalOverview";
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
        isPrincipal: false,
        roleDashboardData: null,
      };
    }

    const state = store.getState();
    const reduxRoles = selectUserRoles(state);
    const reduxPermissions = selectUserPermissions(state);
    const isPrincipal =
      resolvePrimaryDashboardRole(user, reduxRoles) === "PRINCIPAL";

    if (!isPrincipal) {
      return {
        isPrincipal: false,
        roleDashboardData: null,
      };
    }

    const permissions = normalizeUserPermissionsList(user, reduxPermissions);
    const roleDashboardData = await fetchPrincipalDashboardData({
      user,
      permissions,
      signal: request.signal,
    });

    return {
      isPrincipal: true,
      roleDashboardData,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isPrincipal: true,
        roleDashboardData: null,
      };
    }

    return {
      isPrincipal: true,
      roleDashboardData: {
        errorMessage:
          normalized.message ||
          "Unable to load the Principal overview right now.",
      },
    };
  }
}

export default function PrincipalOverviewPage() {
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

  // Keep selector subscribed so role transitions re-evaluate cleanly
  resolvePrimaryDashboardRole(user, reduxRoles);

  return (
    <PrincipalOverview
      user={user}
      permissions={permissions}
      dashboardData={loaderData.roleDashboardData || null}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onRetry={handleRetry}
    />
  );
}
