import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
  getClassSubjectOfferings,
  getSubjects,
  removeClassSubjectOffering,
  syncClassSubjectOfferings,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import store from "../app/store";
import AcademicSetupShell from "../components/AcademicSetup/AcademicSetupShell";
import { resolveAcademicAuthContext } from "../api/academicSetupApi";
import SubjectOffering from "../components/SubjectOffering/SubjectOffering";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyLoaderPayload(loadedSchoolId = null, errorMessage = "") {
  return {
    loadedSchoolId,
    sessions: [],
    selectedSession: null,
    terms: [],
    selectedTerm: null,
    classes: [],
    selectedClass: null,
    subjects: [],
    offerings: [],
    errorMessage,
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return emptyLoaderPayload();
    }

    const state = store.getState();
    const authCtx = resolveAcademicAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canManageSubjects || !authCtx.targetSchoolId) {
      return emptyLoaderPayload(authCtx.targetSchoolId);
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    const [sessionsList, subjectsList] = await Promise.all([
      getAcademicSessions({ schoolId: schoolParam, signal: request.signal }),
      getSubjects({ schoolId: schoolParam, signal: request.signal }),
    ]);

    const safeSessions = Array.isArray(sessionsList) ? sessionsList : [];
    const safeSubjects = Array.isArray(subjectsList) ? subjectsList : [];

    if (safeSessions.length === 0) {
      return {
        ...emptyLoaderPayload(authCtx.targetSchoolId),
        subjects: safeSubjects,
      };
    }

    const url = new URL(request.url);
    const reqSessionId = Number(url.searchParams.get("sessionId"));
    const selectedSession =
      safeSessions.find((s) => s.id === reqSessionId) ||
      safeSessions.find((s) => s.is_active) ||
      safeSessions[0];

    const [termsList, classesList] = await Promise.all([
      getAcademicTerms(selectedSession.id, { signal: request.signal }),
      getAcademicClasses({
        academicSessionId: selectedSession.id,
        schoolId: schoolParam,
        signal: request.signal,
      }),
    ]);

    const safeTerms = Array.isArray(termsList) ? termsList : [];
    const safeClasses = Array.isArray(classesList) ? classesList : [];

    if (safeTerms.length === 0 || safeClasses.length === 0) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        sessions: safeSessions,
        selectedSession,
        terms: safeTerms,
        selectedTerm: safeTerms[0] || null,
        classes: safeClasses,
        selectedClass: safeClasses[0] || null,
        subjects: safeSubjects,
        offerings: [],
        errorMessage: "",
      };
    }

    const reqTermId = Number(url.searchParams.get("termId"));
    const selectedTerm =
      safeTerms.find((t) => t.id === reqTermId) ||
      safeTerms.find((t) => t.is_active) ||
      safeTerms[0];

    const reqClassId = Number(url.searchParams.get("classId"));
    const selectedClass =
      safeClasses.find((c) => c.id === reqClassId) || safeClasses[0];

    const offeringsList = await getClassSubjectOfferings({
      schoolClassId: selectedClass.id,
      academicTermId: selectedTerm.id,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: safeSessions,
      selectedSession,
      terms: safeTerms,
      selectedTerm,
      classes: safeClasses,
      selectedClass,
      subjects: safeSubjects,
      offerings: Array.isArray(offeringsList) ? offeringsList : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return emptyLoaderPayload();
    }
    return emptyLoaderPayload(
      null,
      normalized.message || "Unable to load subject offerings right now."
    );
  }
}

export default function SubjectOfferingPage() {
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

  const [isSaving, setIsSaving] = useState(false);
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
    navigation.location?.pathname === "/dashboard/academic/subject-offerings";
  const isRefreshing = revalidator.state === "loading";

  function handleSelectSession(sessionId) {
    setFeedback(null);
    setSearchParams(sessionId ? { sessionId: String(sessionId) } : {});
  }

  function handleSelectTerm(termId) {
    setFeedback(null);
    const params = {};
    if (loaderData.selectedSession?.id) {
      params.sessionId = String(loaderData.selectedSession.id);
    }
    if (termId) {
      params.termId = String(termId);
    }
    if (loaderData.selectedClass?.id) {
      params.classId = String(loaderData.selectedClass.id);
    }
    setSearchParams(params);
  }

  function handleSelectClass(classId) {
    setFeedback(null);
    const params = {};
    if (loaderData.selectedSession?.id) {
      params.sessionId = String(loaderData.selectedSession.id);
    }
    if (loaderData.selectedTerm?.id) {
      params.termId = String(loaderData.selectedTerm.id);
    }
    if (classId) {
      params.classId = String(classId);
    }
    setSearchParams(params);
  }

  async function handleSaveOfferings(subjectIds) {
    if (
      !loaderData.selectedClass?.id ||
      !loaderData.selectedTerm?.id ||
      isSaving
    ) {
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      await syncClassSubjectOfferings({
        school_class_id: loaderData.selectedClass.id,
        academic_term_id: loaderData.selectedTerm.id,
        subjects: subjectIds,
      });

      setFeedback({
        type: "success",
        title: "Subject offerings saved",
        message: `Updated ${subjectIds.length} active subject offering(s) for ${loaderData.selectedClass.level} ${loaderData.selectedClass.arm} in ${loaderData.selectedTerm.name}.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Failed to save subject offerings",
        message:
          normalized.message ||
          "Unable to synchronize subject offerings. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleClearAllOfferings(activeOfferings) {
    if (!Array.isArray(activeOfferings) || activeOfferings.length === 0 || isSaving) {
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      for (const offering of activeOfferings) {
        await removeClassSubjectOffering(offering.id);
      }

      setFeedback({
        type: "success",
        title: "Offerings cleared",
        message: `Deactivated all active subject offerings for ${loaderData.selectedClass?.level} ${loaderData.selectedClass?.arm} in ${loaderData.selectedTerm?.name}.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Failed to clear offerings",
        message:
          normalized.message ||
          "Unable to deactivate all active offerings. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AcademicSetupShell
      authContext={authContext}
      sectionTitle="Academic Setup"
      sectionDescription="Configure which subjects from the school catalogue are offered to each class arm per term."
    >
      {!authContext.canManageSubjects ? (
        <FormError
          variant="error"
          title="Subject offering permission required"
          message="Your role does not hold manage_subjects permission for this school."
        />
      ) : (
        <SubjectOffering
          sessions={loaderData.sessions}
          selectedSession={loaderData.selectedSession}
          terms={loaderData.terms}
          selectedTerm={loaderData.selectedTerm}
          classes={loaderData.classes}
          selectedClass={loaderData.selectedClass}
          subjects={loaderData.subjects}
          offerings={loaderData.offerings}
          errorMessage={loaderData.errorMessage || ""}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isSaving={isSaving}
          feedback={feedback}
          onSelectSession={handleSelectSession}
          onSelectTerm={handleSelectTerm}
          onSelectClass={handleSelectClass}
          onSaveOfferings={handleSaveOfferings}
          onClearAllOfferings={handleClearAllOfferings}
          onRetry={() => {
            setFeedback(null);
            revalidator.revalidate();
          }}
        />
      )}
    </AcademicSetupShell>
  );
}
