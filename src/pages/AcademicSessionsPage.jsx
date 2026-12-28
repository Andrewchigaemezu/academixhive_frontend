import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import {
  activateAcademicSession,
  createAcademicSession,
  deactivateAcademicSession,
  deleteAcademicSession,
  getAcademicSessions,
  updateAcademicSession,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import store from "../app/store";
import AcademicSessions from "../components/AcademicSessions/AcademicSessions";
import AcademicSetupShell from "../components/AcademicSetup/AcademicSetupShell";
import { resolveAcademicAuthContext } from "../api/academicSetupApi";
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
      return { loadedSchoolId: null, sessions: [], errorMessage: "" };
    }

    const state = store.getState();
    const authCtx = resolveAcademicAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canManageSessions || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        sessions: [],
        errorMessage: "",
      };
    }

    const sessions = await getAcademicSessions({
      schoolId: authCtx.isSuperAdmin ? authCtx.targetSchoolId : undefined,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: Array.isArray(sessions) ? sessions : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return { loadedSchoolId: null, sessions: [], errorMessage: "" };
    }
    return {
      loadedSchoolId: null,
      sessions: [],
      errorMessage:
        normalized.message || "Unable to load academic sessions right now.",
    };
  }
}

export default function AcademicSessionsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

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
    navigation.location?.pathname?.startsWith("/dashboard/academic");
  const isRefreshing = revalidator.state === "loading";

  async function handleCreateSession(payload) {
    setFeedback(null);
    const created = await createAcademicSession({
      ...payload,
      schoolId: authContext.isSuperAdmin ? authContext.targetSchoolId : undefined,
    });
    setFeedback({
      type: "success",
      title: "Session created",
      message: `Academic session "${created.name}" created (inactive by default).`,
    });
    revalidator.revalidate();
  }

  async function handleUpdateSession(sessionId, payload) {
    setFeedback(null);
    const updated = await updateAcademicSession(sessionId, payload);
    setFeedback({
      type: "success",
      title: "Session updated",
      message: `Academic session "${updated.name}" updated successfully.`,
    });
    revalidator.revalidate();
  }

  async function handleActivateSession(session) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      const updated = await activateAcademicSession(session.id);
      setFeedback({
        type: "success",
        title: "Session activated",
        message: `"${updated.name}" is now the active academic session.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Failed to activate session",
        message: normalized.message || "Could not activate academic session.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeactivateSession(session) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      const updated = await deactivateAcademicSession(session.id);
      setFeedback({
        type: "success",
        title: "Session deactivated",
        message: `"${updated.name}" has been deactivated.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Failed to deactivate session",
        message: normalized.message || "Could not deactivate academic session.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeleteSession(session) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      await deleteAcademicSession(session.id);
      setFeedback({
        type: "success",
        title: "Session deleted",
        message: `Academic session "${session.name}" was deleted.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Cannot delete session",
        message: normalized.message || "Could not delete academic session.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <AcademicSetupShell
      authContext={authContext}
      sectionTitle="Academic Setup"
      sectionDescription="Manage academic sessions, terms, class structures, and subject offerings."
    >
      {!authContext.canManageSessions ? (
        <div role="alert">
          You do not have permission (`manage_academic_sessions`) to view or edit
          academic sessions.
        </div>
      ) : (
        <AcademicSessions
          sessions={loaderData.sessions}
          errorMessage={loaderData.errorMessage || ""}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isMutating={isMutating}
          feedback={feedback}
          onCreateSession={handleCreateSession}
          onUpdateSession={handleUpdateSession}
          onActivateSession={handleActivateSession}
          onDeactivateSession={handleDeactivateSession}
          onDeleteSession={handleDeleteSession}
          onRetry={() => {
            setFeedback(null);
            revalidator.revalidate();
          }}
        />
      )}
    </AcademicSetupShell>
  );
}
