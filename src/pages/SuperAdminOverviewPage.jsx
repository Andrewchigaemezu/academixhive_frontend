import { useDispatch, useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import { getSchoolRegistrations, getSchools } from "../api/schoolsApi";
import store from "../app/store";
import SuperAdminOverview from "../components/SuperAdminOverview/SuperAdminOverview";
import {
  clearActiveSchool,
  selectActiveSchool,
  selectCurrentUser,
  selectUserRoles,
  setActiveSchool,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function getFailureMessage(result, fallbackMessage) {
  if (result.status !== "rejected") {
    return "";
  }
  const normalized = normalizeApiError(result.reason);
  if (normalized.isCanceled) {
    return "";
  }
  return normalized.message || fallbackMessage;
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isSuperAdmin: false,
        schools: [],
        schoolsAvailable: true,
        pendingApplicationsTotal: null,
        isPendingAvailable: true,
        errorMessage: "",
        partialWarning: "",
      };
    }

    const state = store.getState();
    const reduxRoles = selectUserRoles(state);
    const effectiveRoles =
      Array.isArray(reduxRoles) && reduxRoles.length > 0
        ? reduxRoles
        : Array.isArray(user.roles) && user.roles.length > 0
          ? user.roles
          : user.role
            ? [user.role]
            : [];

    const isSuperAdmin = effectiveRoles.includes("SUPER_ADMIN");
    if (!isSuperAdmin) {
      return {
        isSuperAdmin: false,
        schools: [],
        schoolsAvailable: true,
        pendingApplicationsTotal: null,
        isPendingAvailable: true,
        errorMessage: "",
        partialWarning: "",
      };
    }

    const [schoolsResult, pendingResult] = await Promise.allSettled([
      getSchools({ signal: request.signal }),
      getSchoolRegistrations({
        status: "PENDING",
        page: 1,
        perPage: 1,
        signal: request.signal,
      }),
    ]);

    if (request.signal?.aborted) {
      return {
        isSuperAdmin: true,
        schools: [],
        schoolsAvailable: true,
        pendingApplicationsTotal: null,
        isPendingAvailable: true,
        errorMessage: "",
        partialWarning: "",
      };
    }

    const schoolsAvailable =
      schoolsResult.status === "fulfilled" && Array.isArray(schoolsResult.value);
    const schools = schoolsAvailable ? schoolsResult.value : [];

    const isPendingAvailable =
      pendingResult.status === "fulfilled" &&
      typeof pendingResult.value?.total === "number";
    const pendingApplicationsTotal = isPendingAvailable
      ? pendingResult.value.total
      : null;

    const schoolsErrorMsg = schoolsAvailable
      ? ""
      : getFailureMessage(schoolsResult, "Could not load registered schools.");
    const pendingErrorMsg = isPendingAvailable
      ? ""
      : getFailureMessage(
          pendingResult,
          "Could not load pending registration applications count."
        );

    let errorMessage = "";
    let partialWarning = "";

    if (!schoolsAvailable && !isPendingAvailable) {
      errorMessage =
        schoolsErrorMsg ||
        pendingErrorMsg ||
        "Unable to load platform statistics right now. Please try again.";
    } else if (!schoolsAvailable) {
      partialWarning =
        schoolsErrorMsg || "Registered schools list could not be loaded.";
    } else if (!isPendingAvailable) {
      partialWarning =
        pendingErrorMsg ||
        "Pending applications count could not be retrieved.";
    }

    return {
      isSuperAdmin: true,
      schools,
      schoolsAvailable,
      pendingApplicationsTotal,
      isPendingAvailable,
      errorMessage,
      partialWarning,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isSuperAdmin: true,
        schools: [],
        schoolsAvailable: true,
        pendingApplicationsTotal: null,
        isPendingAvailable: true,
        errorMessage: "",
        partialWarning: "",
      };
    }

    return {
      isSuperAdmin: true,
      schools: [],
      schoolsAvailable: false,
      pendingApplicationsTotal: null,
      isPendingAvailable: false,
      errorMessage:
        normalized.message ||
        "Unable to load the platform overview right now.",
      partialWarning: "",
    };
  }
}

export default function SuperAdminOverviewPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const dispatch = useDispatch();

  const user = useSelector(selectCurrentUser);
  const reduxRoles = useSelector(selectUserRoles);
  const activeSchool = useSelector(selectActiveSchool);

  const isSuperAdmin =
    typeof loaderData.isSuperAdmin === "boolean"
      ? loaderData.isSuperAdmin
      : Array.isArray(reduxRoles) && reduxRoles.includes("SUPER_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard";
  const isRefreshing = revalidator.state === "loading";

  function handleSelectSchool(school) {
    if (!school?.id) {
      return;
    }
    if (activeSchool?.id === school.id) {
      dispatch(clearActiveSchool());
    } else {
      dispatch(setActiveSchool(school));
    }
  }

  function handleRetry() {
    revalidator.revalidate();
  }

  return (
    <SuperAdminOverview
      user={user}
      activeSchool={activeSchool}
      isSuperAdmin={isSuperAdmin}
      schools={loaderData.schools}
      schoolsAvailable={loaderData.schoolsAvailable !== false}
      pendingApplicationsTotal={loaderData.pendingApplicationsTotal ?? null}
      isPendingAvailable={loaderData.isPendingAvailable !== false}
      errorMessage={loaderData.errorMessage || ""}
      partialWarning={loaderData.partialWarning || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onSelectSchool={handleSelectSchool}
      onRetry={handleRetry}
    />
  );
}
