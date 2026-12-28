import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  deactivateSchool,
  getSchoolById,
  getSchoolRegistrations,
  reactivateSchool,
} from "../api/schoolsApi";
import store from "../app/store";
import SchoolDetails from "../components/SchoolDetails/SchoolDetails";
import {
  clearActiveSchool,
  selectActiveSchool,
  selectCurrentUser,
  selectUserRoles,
  setActiveSchool,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function parseSchoolIdParam(rawId) {
  if (typeof rawId !== "string" || !/^\d+$/.test(rawId.trim())) {
    return null;
  }
  const parsed = Number(rawId.trim());
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ params, request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isSuperAdmin: false,
        school: null,
        registration: null,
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
        school: null,
        registration: null,
        errorMessage: "",
      };
    }

    const schoolId = parseSchoolIdParam(params?.schoolId);
    if (!schoolId) {
      return {
        isSuperAdmin: true,
        school: null,
        registration: null,
        errorMessage: "Invalid school identifier requested.",
      };
    }

    const [schoolResult, registrationsResult] = await Promise.allSettled([
      getSchoolById(schoolId, { signal: request.signal }),
      getSchoolRegistrations({
        status: "APPROVED",
        page: 1,
        perPage: 100,
        signal: request.signal,
      }),
    ]);

    if (request.signal?.aborted) {
      return {
        isSuperAdmin: true,
        school: null,
        registration: null,
        errorMessage: "",
      };
    }

    if (schoolResult.status !== "fulfilled" || !schoolResult.value) {
      const normalized = normalizeApiError(schoolResult.reason);
      if (normalized.isCanceled) {
        return {
          isSuperAdmin: true,
          school: null,
          registration: null,
          errorMessage: "",
        };
      }
      return {
        isSuperAdmin: true,
        school: null,
        registration: null,
        errorMessage:
          normalized.message || "Unable to retrieve the requested school.",
      };
    }

    const school = schoolResult.value;
    let registration = null;
    if (
      registrationsResult.status === "fulfilled" &&
      Array.isArray(registrationsResult.value?.items)
    ) {
      registration =
        registrationsResult.value.items.find(
          (item) => item?.created_school_id === school.id
        ) || null;
    }

    return {
      isSuperAdmin: true,
      school,
      registration,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isSuperAdmin: true,
        school: null,
        registration: null,
        errorMessage: "",
      };
    }

    return {
      isSuperAdmin: true,
      school: null,
      registration: null,
      errorMessage:
        normalized.message || "Unable to retrieve the requested school.",
    };
  }
}

export default function SchoolDetailsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const dispatch = useDispatch();

  const currentUser = useSelector(selectCurrentUser);
  const reduxRoles = useSelector(selectUserRoles);
  const activeSchool = useSelector(selectActiveSchool);

  const [overrideState, setOverrideState] = useState({
    baseSchool: null,
    updatedSchool: null,
  });
  const [isMutating, setIsMutating] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const schoolState =
    overrideState.baseSchool === loaderData.school && overrideState.updatedSchool
      ? overrideState.updatedSchool
      : loaderData.school || null;

  const isSuperAdmin =
    typeof loaderData.isSuperAdmin === "boolean"
      ? loaderData.isSuperAdmin
      : Array.isArray(reduxRoles) && reduxRoles.includes("SUPER_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname?.startsWith("/dashboard/schools/");
  const isRefreshing = revalidator.state === "loading";
  const isSelectedWorkspace = Boolean(
    schoolState?.id && activeSchool?.id === schoolState.id
  );

  function handleToggleWorkspace() {
    if (!schoolState?.id) {
      return;
    }
    if (isSelectedWorkspace) {
      dispatch(clearActiveSchool());
    } else {
      dispatch(setActiveSchool(schoolState));
    }
  }

  async function handleConfirmStatusToggle() {
    if (!schoolState?.id || isMutating) {
      return;
    }

    const isCurrentlyActive = schoolState.is_active !== false;
    setIsMutating(true);
    setFeedback(null);

    try {
      const updated = isCurrentlyActive
        ? await deactivateSchool(schoolState.id)
        : await reactivateSchool(schoolState.id);

      setOverrideState({
        baseSchool: loaderData.school,
        updatedSchool: updated,
      });

      if (activeSchool?.id === updated.id) {
        dispatch(setActiveSchool(updated));
      }

      setFeedback({
        type: "success",
        title: isCurrentlyActive ? "School deactivated" : "School reactivated",
        message: `${updated.name} is now ${
          updated.is_active !== false ? "active" : "inactive"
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
      setIsMutating(false);
    }
  }

  return (
    <SchoolDetails
      isSuperAdmin={isSuperAdmin}
      school={schoolState}
      ownerUser={currentUser}
      registration={loaderData.registration || null}
      isSelectedWorkspace={isSelectedWorkspace}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      isMutating={isMutating}
      feedback={feedback}
      onToggleWorkspace={handleToggleWorkspace}
      onConfirmStatusToggle={handleConfirmStatusToggle}
      onRetry={() => {
        setFeedback(null);
        revalidator.revalidate();
      }}
    />
  );
}
