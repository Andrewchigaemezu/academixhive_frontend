import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useLoaderData, useNavigate, useRevalidator } from "react-router-dom";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  getVisibleRegistrationConfirmation,
  registerStudent,
  resolveStudentAuthContext,
  resolveStudentPlacementLabels,
} from "../api/studentsApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import FormError from "../components/shared/FormError";
import StudentForm from "../components/StudentManagement/StudentForm";
import StudentManagementShell from "../components/StudentManagement/StudentManagementShell";
import StudentRegistrationConfirmation from "../components/StudentManagement/StudentRegistrationConfirmation";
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
        teacherFormAssignments: null,
        sessions: [],
        initialSessionId: "",
        initialTerms: [],
        initialClasses: [],
        errorMessage: "",
      };
    }

    const state = store.getState();
    const roles = selectUserRoles(state);
    const permissions = selectUserPermissions(state);
    const activeSchool = selectActiveSchool(state);

    let teacherFormAssignments = null;
    const isAdmin =
      roles.includes("SUPER_ADMIN") ||
      roles.includes("PRINCIPAL") ||
      roles.includes("ICT_ADMIN");

    if (!isAdmin && roles.includes("TEACHER")) {
      try {
        const myData = await getMyTeachingAssignments({
          signal: request.signal,
        });
        teacherFormAssignments = Array.isArray(myData?.form_teacher_assignments)
          ? myData.form_teacher_assignments
          : [];
      } catch {
        teacherFormAssignments = [];
      }
    }

    const authCtx = resolveStudentAuthContext(
      user,
      roles,
      permissions,
      activeSchool,
      teacherFormAssignments
    );

    if (!authCtx.canCreateStudents || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        teacherFormAssignments,
        sessions: [],
        initialSessionId: "",
        initialTerms: [],
        initialClasses: [],
        errorMessage: "",
      };
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    const sessionsList = await getAcademicSessions({
      schoolId: schoolParam,
      signal: request.signal,
    });
    const safeSessions = Array.isArray(sessionsList) ? sessionsList : [];

    if (safeSessions.length === 0) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        teacherFormAssignments,
        sessions: [],
        initialSessionId: "",
        initialTerms: [],
        initialClasses: [],
        errorMessage: "",
      };
    }

    const defaultSession =
      safeSessions.find((s) => s.is_active) || safeSessions[0];
    const [termsList, classesList] = await Promise.all([
      getAcademicTerms(defaultSession.id, { signal: request.signal }),
      getAcademicClasses({
        academicSessionId: defaultSession.id,
        schoolId: schoolParam,
        signal: request.signal,
      }),
    ]);

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      teacherFormAssignments,
      sessions: safeSessions,
      initialSessionId: String(defaultSession.id),
      initialTerms: Array.isArray(termsList) ? termsList : [],
      initialClasses: Array.isArray(classesList) ? classesList : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        loadedSchoolId: null,
        teacherFormAssignments: null,
        sessions: [],
        initialSessionId: "",
        initialTerms: [],
        initialClasses: [],
        errorMessage: "",
      };
    }
    return {
      loadedSchoolId: null,
      teacherFormAssignments: null,
      sessions: [],
      initialSessionId: "",
      initialTerms: [],
      initialClasses: [],
      errorMessage:
        normalized.message || "Unable to load registration options.",
    };
  }
}

export default function RegisterStudentPage() {
  const loaderData = useLoaderData() || {};
  const navigate = useNavigate();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveStudentAuthContext(
    user,
    roles,
    permissions,
    activeSchool,
    loaderData.teacherFormAssignments
  );

  const [placementState, setPlacementState] = useState({
    baseSchoolId: null,
    sessionId: "",
    termId: "",
    classId: "",
    terms: [],
    classes: [],
  });
  const [loadingPlacementOptions, setLoadingPlacementOptions] = useState(false);
  const [placementLoadError, setPlacementLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [formResetKey, setFormResetKey] = useState(0);
  const [confirmationState, setConfirmationState] = useState({
    schoolId: null,
    student: null,
    placement: null,
  });

  const regNumberInputRef = useRef(null);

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

  const syncedToLoader =
    placementState.baseSchoolId === loaderData.loadedSchoolId;

  const effectiveSessionId = syncedToLoader
    ? placementState.sessionId
    : loaderData.initialSessionId || "";
  const rawTerms = syncedToLoader
    ? placementState.terms
    : loaderData.initialTerms || [];
  const rawClasses = syncedToLoader
    ? placementState.classes
    : loaderData.initialClasses || [];
  const effectiveTermId = syncedToLoader ? placementState.termId : "";
  const effectiveClassId = syncedToLoader ? placementState.classId : "";

  const formAssignments = Array.isArray(loaderData.teacherFormAssignments)
    ? loaderData.teacherFormAssignments
    : [];

  const availableSessions = authContext.isTeacherOnly
    ? (loaderData.sessions || []).filter((s) =>
        formAssignments.some((a) => a.academic_session_id === s.id)
      )
    : loaderData.sessions || [];

  const availableTerms = authContext.isTeacherOnly
    ? rawTerms.filter((t) =>
        formAssignments.some((a) => a.academic_term_id === t.id)
      )
    : rawTerms;

  const availableClasses = authContext.isTeacherOnly
    ? rawClasses.filter((c) =>
        formAssignments.some(
          (a) =>
            a.school_class_id === c.id &&
            (!effectiveTermId ||
              String(a.academic_term_id) === String(effectiveTermId))
        )
      )
    : rawClasses;

  async function handleSessionChange(nextSessionId) {
    setApiError("");
    setPlacementLoadError("");

    if (!nextSessionId) {
      setPlacementState({
        baseSchoolId: loaderData.loadedSchoolId,
        sessionId: "",
        termId: "",
        classId: "",
        terms: [],
        classes: [],
      });
      return;
    }

    setPlacementState({
      baseSchoolId: loaderData.loadedSchoolId,
      sessionId: String(nextSessionId),
      termId: "",
      classId: "",
      terms: [],
      classes: [],
    });
    setLoadingPlacementOptions(true);

    try {
      const schoolParam = authContext.isSuperAdmin
        ? authContext.targetSchoolId
        : undefined;
      const [termsList, classesList] = await Promise.all([
        getAcademicTerms(Number(nextSessionId)),
        getAcademicClasses({
          academicSessionId: Number(nextSessionId),
          schoolId: schoolParam,
        }),
      ]);

      setPlacementState({
        baseSchoolId: loaderData.loadedSchoolId,
        sessionId: String(nextSessionId),
        termId: "",
        classId: "",
        terms: Array.isArray(termsList) ? termsList : [],
        classes: Array.isArray(classesList) ? classesList : [],
      });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setPlacementLoadError(
        normalized.message || "Unable to load terms and classes for session."
      );
    } finally {
      setLoadingPlacementOptions(false);
    }
  }

  function handleTermChange(nextTermId) {
    setApiError("");
    setPlacementState({
      baseSchoolId: loaderData.loadedSchoolId,
      sessionId: effectiveSessionId,
      termId: String(nextTermId || ""),
      classId: "",
      terms: rawTerms,
      classes: rawClasses,
    });
  }

  function handleClassChange(nextClassId) {
    setApiError("");
    setPlacementState({
      baseSchoolId: loaderData.loadedSchoolId,
      sessionId: effectiveSessionId,
      termId: effectiveTermId,
      classId: String(nextClassId || ""),
      terms: rawTerms,
      classes: rawClasses,
    });
  }

  async function handleSubmitRegistration(values) {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setApiError("");

    const resolvedPlacement = resolveStudentPlacementLabels({
      sessions: availableSessions,
      terms: availableTerms,
      classes: availableClasses,
      academicSessionId: values.academic_session_id,
      academicTermId: values.academic_term_id,
      schoolClassId: values.school_class_id,
    });

    try {
      const created = await registerStudent({
        ...values,
        ...(authContext.isSuperAdmin && authContext.targetSchoolId
          ? { school_id: authContext.targetSchoolId }
          : {}),
      });

      setConfirmationState({
        schoolId:
          authContext.targetSchoolId ?? loaderData.loadedSchoolId ?? null,
        student: created,
        placement: resolvedPlacement,
      });
      setFormResetKey((prev) => prev + 1);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setApiError(
        normalized.message || "Unable to register student. Please review inputs."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRegisterAnother() {
    const inputEl = regNumberInputRef.current;
    if (inputEl && typeof inputEl.focus === "function") {
      try {
        inputEl.focus({ preventScroll: true });
      } catch {
        inputEl.focus();
      }
    }
  }

  function handleDismissConfirmation() {
    setConfirmationState({
      schoolId: null,
      student: null,
      placement: null,
    });
  }

  const activeSchoolScopeId = authContext.isSuperAdmin
    ? (authContext.targetSchoolId ?? null)
    : (authContext.targetSchoolId ?? loaderData.loadedSchoolId ?? null);
  const visibleConfirmation = getVisibleRegistrationConfirmation({
    confirmationState,
    loadedSchoolId: loaderData.loadedSchoolId ?? null,
    targetSchoolId: activeSchoolScopeId,
  });

  return (
    <StudentManagementShell
      authContext={authContext}
      sectionTitle="Register Student"
      sectionDescription="Register a new student and establish their initial academic session, term, and class placement."
    >
      {!authContext.canCreateStudents ? (
        <FormError
          variant="error"
          title="Student registration permission required"
          message={
            authContext.isTeacherOnly
              ? "Only active Form Teachers (in their assigned class/term) or authorized administrators may register students."
              : "Your role does not hold create_students permission for this school."
          }
        />
      ) : loaderData.errorMessage ? (
        <FormError
          variant="error"
          title="Unable to initialize student registration"
          message={loaderData.errorMessage}
        />
      ) : availableSessions.length === 0 ? (
        <div>
          <FormError
            variant="warning"
            title="Academic calendar setup required"
            message="At least one academic session, term, and class must be configured before registering students."
          />
          <div style={{ marginTop: "1.2rem" }}>
            <Link to="/dashboard/academic/sessions">
              Go to Academic Sessions →
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          {visibleConfirmation && (
            <StudentRegistrationConfirmation
              student={visibleConfirmation.student}
              placement={visibleConfirmation.placement}
              canViewStudents={authContext.canViewStudents}
              onRegisterAnother={handleRegisterAnother}
              onDismiss={handleDismissConfirmation}
            />
          )}

          <StudentForm
            key={`${activeSchoolScopeId ?? "none"}:${formResetKey}`}
            mode="create"
            sessions={availableSessions}
            terms={availableTerms}
            classes={availableClasses}
            selectedSessionId={effectiveSessionId}
            selectedTermId={effectiveTermId}
            selectedClassId={effectiveClassId}
            loadingPlacementOptions={loadingPlacementOptions}
            isSubmitting={isSubmitting}
            apiError={apiError || placementLoadError}
            registrationNumberInputRef={regNumberInputRef}
            onSessionChange={handleSessionChange}
            onTermChange={handleTermChange}
            onClassChange={handleClassChange}
            onSubmit={handleSubmitRegistration}
            onCancel={() => navigate("/dashboard/students")}
          />
        </div>
      )}
    </StudentManagementShell>
  );
}
