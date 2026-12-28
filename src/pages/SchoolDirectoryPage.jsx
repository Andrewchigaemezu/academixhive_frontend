import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  deactivateSchool,
  getSchools,
  reactivateSchool,
} from "../api/schoolsApi";
import store from "../app/store";
import SchoolDirectory from "../components/SchoolDirectory/SchoolDirectory";
import {
  selectActiveSchool,
  selectUserRoles,
  setActiveSchool,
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
        isSuperAdmin: false,
        schools: [],
        errorMessage: "",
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
        errorMessage: "",
      };
    }

    const schools = await getSchools({ signal: request.signal });
    return {
      isSuperAdmin: true,
      schools: Array.isArray(schools) ? schools : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isSuperAdmin: true,
        schools: [],
        errorMessage: "",
      };
    }

    return {
      isSuperAdmin: true,
      schools: [],
      errorMessage:
        normalized.message || "Unable to load schools directory right now.",
    };
  }
}

export default function SchoolDirectoryPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const dispatch = useDispatch();

  const reduxRoles = useSelector(selectUserRoles);
  const activeSchool = useSelector(selectActiveSchool);

  const [overrideState, setOverrideState] = useState({
    baseSchools: null,
    updatesById: {},
  });
  const [pendingSchoolId, setPendingSchoolId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const baseSchools = Array.isArray(loaderData.schools) ? loaderData.schools : [];
  const activeOverrides =
    overrideState.baseSchools === loaderData.schools
      ? overrideState.updatesById
      : {};
  const schoolsState = baseSchools.map(
    (item) => activeOverrides[item.id] || item
  );

  const isSuperAdmin =
    typeof loaderData.isSuperAdmin === "boolean"
      ? loaderData.isSuperAdmin
      : Array.isArray(reduxRoles) && reduxRoles.includes("SUPER_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/schools";
  const isRefreshing = revalidator.state === "loading";

  async function handleToggleSchoolStatus(school) {
    if (!school?.id || pendingSchoolId !== null) {
      return;
    }

    const isCurrentlyActive = school.is_active !== false;
    setPendingSchoolId(school.id);
    setFeedback(null);

    try {
      const updatedSchool = isCurrentlyActive
        ? await deactivateSchool(school.id)
        : await reactivateSchool(school.id);

      setOverrideState((prev) => ({
        baseSchools: loaderData.schools,
        updatesById: {
          ...(prev.baseSchools === loaderData.schools ? prev.updatesById : {}),
          [updatedSchool.id]: updatedSchool,
        },
      }));

      if (activeSchool?.id === updatedSchool.id) {
        dispatch(setActiveSchool(updatedSchool));
      }

      setFeedback({
        type: "success",
        title: isCurrentlyActive ? "School deactivated" : "School reactivated",
        message: `${updatedSchool.name} is now ${
          updatedSchool.is_active !== false ? "active" : "inactive"
        }.`,
      });

      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: isCurrentlyActive
          ? "Failed to deactivate school"
          : "Failed to reactivate school",
        message:
          normalized.message ||
          "Could not update school status. Please try again.",
      });
    } finally {
      setPendingSchoolId(null);
    }
  }

  return (
    <SchoolDirectory
      isSuperAdmin={isSuperAdmin}
      schools={schoolsState}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      pendingSchoolId={pendingSchoolId}
      feedback={feedback}
      onToggleSchoolStatus={handleToggleSchoolStatus}
      onRetry={() => {
        setFeedback(null);
        revalidator.revalidate();
      }}
    />
  );
}
