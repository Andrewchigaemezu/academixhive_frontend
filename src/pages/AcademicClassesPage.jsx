import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import {
  createAcademicClass,
  deleteAcademicClass,
  getAcademicClasses,
  getAcademicSessions,
  updateAcademicClass,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import store from "../app/store";
import AcademicClasses from "../components/AcademicClasses/AcademicClasses";
import AcademicSetupShell from "../components/AcademicSetup/AcademicSetupShell";
import { resolveAcademicAuthContext } from "../api/academicSetupApi";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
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
        loadedSchoolId: null,
        sessions: [],
        selectedSession: null,
        classes: [],
        errorMessage: "",
      };
    }

    const state = store.getState();
    const authCtx = resolveAcademicAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canManageClasses || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        sessions: [],
        selectedSession: null,
        classes: [],
        errorMessage: "",
      };
    }

    const sessionsList = await getAcademicSessions({
      schoolId: authCtx.isSuperAdmin ? authCtx.targetSchoolId : undefined,
      signal: request.signal,
    });
    const safeSessions = Array.isArray(sessionsList) ? sessionsList : [];

    if (safeSessions.length === 0) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        sessions: [],
        selectedSession: null,
        classes: [],
        errorMessage: "",
      };
    }

    const url = new URL(request.url);
    const requestedSessionId = Number(url.searchParams.get("sessionId"));
    const selectedSession =
      safeSessions.find((s) => s.id === requestedSessionId) ||
      safeSessions.find((s) => s.is_active) ||
      safeSessions[0];

    const classesList = await getAcademicClasses({
      academicSessionId: selectedSession.id,
      schoolId: authCtx.isSuperAdmin ? authCtx.targetSchoolId : undefined,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: safeSessions,
      selectedSession,
      classes: Array.isArray(classesList) ? classesList : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        loadedSchoolId: null,
        sessions: [],
        selectedSession: null,
        classes: [],
        errorMessage: "",
      };
    }
    return {
      loadedSchoolId: null,
      sessions: [],
      selectedSession: null,
      classes: [],
      errorMessage:
        normalized.message || "Unable to load school classes right now.",
    };
  }
}

export default function AcademicClassesPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [, setSearchParams] = useSearchParams();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveAcademicAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const [isMutating, setIsMutating] = useState(false);
  const [feedback, setFeedback] = useState(null);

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

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/academic/classes";
  const isRefreshing = revalidator.state === "loading";

  async function handleCreateClass(payload) {
    setFeedback(null);
    const created = await createAcademicClass({
      ...payload,
      school_id: authContext.isSuperAdmin ? authContext.targetSchoolId : undefined,
    });
    setFeedback({
      type: "success",
      title: "Class created",
      message: `Class "${created.level} ${created.arm}" added successfully.`,
    });
    revalidator.revalidate();
  }

  async function handleUpdateClass(classId, payload) {
    setFeedback(null);
    const updated = await updateAcademicClass(classId, payload);
    setFeedback({
      type: "success",
      title: "Class updated",
      message: `Class "${updated.level} ${updated.arm}" updated.`,
    });
    revalidator.revalidate();
  }

  async function handleDeleteClass(cls) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      await deleteAcademicClass(cls.id);
      setFeedback({
        type: "success",
        title: "Class deleted",
        message: `Class "${cls.level} ${cls.arm}" was deleted.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Cannot delete class",
        message: normalized.message || "Could not delete class.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <AcademicSetupShell
      authContext={authContext}
      sectionTitle="Academic Setup"
      sectionDescription="Manage session-scoped class levels (Primary 1–SS 3) and their arms."
    >
      {!authContext.canManageClasses ? (
        <FormError
          variant="error"
          title="Classes permission required"
          message="Your role does not hold manage_classes permission for this school."
        />
      ) : (
        <AcademicClasses
          sessions={loaderData.sessions}
          selectedSession={loaderData.selectedSession}
          classes={loaderData.classes}
          errorMessage={loaderData.errorMessage || ""}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isMutating={isMutating}
          feedback={feedback}
          onSelectSession={(nextId) => {
            setFeedback(null);
            setSearchParams(nextId ? { sessionId: String(nextId) } : {});
          }}
          onCreateClass={handleCreateClass}
          onUpdateClass={handleUpdateClass}
          onDeleteClass={handleDeleteClass}
          onRetry={() => {
            setFeedback(null);
            revalidator.revalidate();
          }}
        />
      )}
    </AcademicSetupShell>
  );
}
