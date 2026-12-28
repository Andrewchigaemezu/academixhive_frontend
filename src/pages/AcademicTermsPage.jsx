import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import {
  activateAcademicTerm,
  createAcademicTerm,
  deactivateAcademicTerm,
  deleteAcademicTerm,
  getAcademicSessions,
  getAcademicTerms,
  updateAcademicTerm,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import store from "../app/store";
import AcademicSetupShell from "../components/AcademicSetup/AcademicSetupShell";
import { resolveAcademicAuthContext } from "../api/academicSetupApi";
import AcademicTerms from "../components/AcademicTerms/AcademicTerms";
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
        terms: [],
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

    if (!authCtx.canManageSessions || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        sessions: [],
        selectedSession: null,
        terms: [],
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
        terms: [],
        errorMessage: "",
      };
    }

    const url = new URL(request.url);
    const requestedSessionId = Number(url.searchParams.get("sessionId"));
    const selectedSession =
      safeSessions.find((s) => s.id === requestedSessionId) ||
      safeSessions.find((s) => s.is_active) ||
      safeSessions[0];

    const termsList = await getAcademicTerms(selectedSession.id, {
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: safeSessions,
      selectedSession,
      terms: Array.isArray(termsList) ? termsList : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        loadedSchoolId: null,
        sessions: [],
        selectedSession: null,
        terms: [],
        errorMessage: "",
      };
    }
    return {
      loadedSchoolId: null,
      sessions: [],
      selectedSession: null,
      terms: [],
      errorMessage:
        normalized.message || "Unable to load academic terms right now.",
    };
  }
}

export default function AcademicTermsPage() {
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
    navigation.location?.pathname === "/dashboard/academic/terms";
  const isRefreshing = revalidator.state === "loading";

  async function handleCreateTerm(sessionId, payload) {
    setFeedback(null);
    const created = await createAcademicTerm(sessionId, payload);
    setFeedback({
      type: "success",
      title: "Term added",
      message: `Term ${created.term_number} ("${created.name}") created.`,
    });
    revalidator.revalidate();
  }

  async function handleUpdateTerm(termId, payload) {
    setFeedback(null);
    const updated = await updateAcademicTerm(termId, payload);
    setFeedback({
      type: "success",
      title: "Term updated",
      message: `Term ${updated.term_number} ("${updated.name}") updated.`,
    });
    revalidator.revalidate();
  }

  async function handleActivateTerm(term) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      const updated = await activateAcademicTerm(term.id);
      setFeedback({
        type: "success",
        title: "Term activated",
        message: `Term ${updated.term_number} ("${updated.name}") is now active.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Failed to activate term",
        message: normalized.message || "Could not activate term.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeactivateTerm(term) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      const updated = await deactivateAcademicTerm(term.id);
      setFeedback({
        type: "success",
        title: "Term deactivated",
        message: `Term ${updated.term_number} ("${updated.name}") deactivated.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Failed to deactivate term",
        message: normalized.message || "Could not deactivate term.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeleteTerm(term) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      await deleteAcademicTerm(term.id);
      setFeedback({
        type: "success",
        title: "Term deleted",
        message: `Term "${term.name}" deleted.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Cannot delete term",
        message: normalized.message || "Could not delete term.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <AcademicSetupShell
      authContext={authContext}
      sectionTitle="Academic Setup"
      sectionDescription="Configure terms within an academic session, ordering, and active term boundaries."
    >
      {!authContext.canManageSessions ? (
        <div role="alert">
          You do not have permission (`manage_academic_sessions`) to view or edit
          academic terms.
        </div>
      ) : (
        <AcademicTerms
          sessions={loaderData.sessions}
          selectedSession={loaderData.selectedSession}
          terms={loaderData.terms}
          errorMessage={loaderData.errorMessage || ""}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isMutating={isMutating}
          feedback={feedback}
          onSelectSession={(nextId) => {
            setFeedback(null);
            setSearchParams(nextId ? { sessionId: String(nextId) } : {});
          }}
          onCreateTerm={handleCreateTerm}
          onUpdateTerm={handleUpdateTerm}
          onActivateTerm={handleActivateTerm}
          onDeactivateTerm={handleDeactivateTerm}
          onDeleteTerm={handleDeleteTerm}
          onRetry={() => {
            setFeedback(null);
            revalidator.revalidate();
          }}
        />
      )}
    </AcademicSetupShell>
  );
}
