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
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  createFormTeacherAssignment,
  getFormTeacherAssignment,
  listFormTeachersByTeacher,
  listFormTeachersForClassTerm,
  listTeachers,
  removeFormTeacherAssignment,
  resolveTeacherAssignmentAuthContext,
  updateFormTeacherAssignment,
} from "../api/teacherAssignmentsApi";
import store from "../app/store";
import FormError from "../components/shared/FormError";
import FormTeacherAssignments from "../components/TeacherAssignments/FormTeacherAssignments";
import TeacherAssignmentsShell from "../components/TeacherAssignments/TeacherAssignmentsShell";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyFormTeacherPayload(loadedSchoolId = null, errorMessage = "") {
  return {
    loadedSchoolId,
    sessions: [],
    selectedSession: null,
    terms: [],
    selectedTerm: null,
    classes: [],
    selectedClass: null,
    teachers: [],
    filterTeacherId: "",
    statusFilter: "all",
    assignments: [],
    teachersError: "",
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
      return emptyFormTeacherPayload();
    }

    const state = store.getState();
    const authCtx = resolveTeacherAssignmentAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canAssignFormTeachers || !authCtx.targetSchoolId) {
      return emptyFormTeacherPayload(authCtx.targetSchoolId);
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    let teachersList = [];
    let teachersError = "";

    const [sessionsRes, teachersRes] = await Promise.allSettled([
      getAcademicSessions({ schoolId: schoolParam, signal: request.signal }),
      listTeachers({ schoolId: schoolParam, signal: request.signal }),
    ]);

    if (sessionsRes.status === "rejected") {
      throw sessionsRes.reason;
    }

    if (teachersRes.status === "fulfilled") {
      teachersList = Array.isArray(teachersRes.value) ? teachersRes.value : [];
    } else {
      const tErr = normalizeApiError(teachersRes.reason);
      if (tErr.isCanceled) {
        return emptyFormTeacherPayload();
      }
      teachersError =
        tErr.status === 403
          ? "Backend teacher listing (GET /api/teachers) requires assign_subject_teachers permission."
          : tErr.message || "Unable to load teachers.";
    }

    const safeSessions = Array.isArray(sessionsRes.value)
      ? sessionsRes.value
      : [];

    if (safeSessions.length === 0) {
      return {
        ...emptyFormTeacherPayload(authCtx.targetSchoolId),
        teachers: teachersList,
        teachersError,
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

    const reqTermId = Number(url.searchParams.get("termId"));
    const selectedTerm =
      safeTerms.find((t) => t.id === reqTermId) ||
      safeTerms.find((t) => t.is_active) ||
      safeTerms[0] ||
      null;

    const reqClassId = Number(url.searchParams.get("classId"));
    const selectedClass =
      safeClasses.find((c) => c.id === reqClassId) || safeClasses[0] || null;

    const rawTeacherId = (url.searchParams.get("filterTeacherId") || "").trim();
    const matchedTeacher = teachersList.find(
      (t) => String(t.id) === rawTeacherId
    );
    const filterTeacherId = matchedTeacher ? String(matchedTeacher.id) : "";

    const rawStatus = (url.searchParams.get("is_active") || "all")
      .trim()
      .toLowerCase();
    const statusFilter =
      rawStatus === "true" || rawStatus === "false" ? rawStatus : "all";
    const isActiveBool =
      statusFilter === "true"
        ? true
        : statusFilter === "false"
          ? false
          : undefined;

    let assignments = [];
    if (filterTeacherId) {
      assignments = await listFormTeachersByTeacher({
        teacherId: Number(filterTeacherId),
        isActive: isActiveBool,
        signal: request.signal,
      });
    } else if (selectedClass?.id && selectedTerm?.id) {
      assignments = await listFormTeachersForClassTerm({
        schoolClassId: selectedClass.id,
        academicTermId: selectedTerm.id,
        isActive: isActiveBool,
        signal: request.signal,
      });
    }

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: safeSessions,
      selectedSession,
      terms: safeTerms,
      selectedTerm,
      classes: safeClasses,
      selectedClass,
      teachers: teachersList,
      filterTeacherId,
      statusFilter,
      assignments,
      teachersError,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return emptyFormTeacherPayload();
    }
    return emptyFormTeacherPayload(
      null,
      normalized.message || "Unable to load form teacher assignments."
    );
  }
}

export default function FormTeacherAssignmentsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveTeacherAssignmentAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [pendingAssignmentId, setPendingAssignmentId] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectedAssignment, setInspectedAssignment] = useState(null);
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
    navigation.location?.pathname ===
      "/dashboard/teacher-assignments/form-teachers";
  const isRefreshing = revalidator.state === "loading";

  function updateParams(changes) {
    setFeedback(null);
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(changes)) {
      if (v) {
        next.set(k, String(v));
      } else {
        next.delete(k);
      }
    }
    setSearchParams(next);
  }

  async function handleCreateAssignment(payload) {
    if (isCreating) {
      return false;
    }
    setIsCreating(true);
    setCreateError("");
    setFeedback(null);

    try {
      await createFormTeacherAssignment(payload);
      setFeedback({
        type: "success",
        title: "Form teacher assigned",
        message: "The form teacher assignment was saved successfully.",
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setCreateError(
        normalized.message || "Unable to create form teacher assignment."
      );
      return false;
    } finally {
      setIsCreating(false);
    }
  }

  async function handleInspectAssignment(assignmentId) {
    if (isInspecting) {
      return;
    }
    setIsInspecting(true);
    setFeedback(null);
    try {
      const detail = await getFormTeacherAssignment(assignmentId);
      setInspectedAssignment(detail);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Unable to fetch assignment details",
        message: normalized.message,
      });
    } finally {
      setIsInspecting(false);
    }
  }

  async function handleTogglePortfolio(assignment) {
    if (pendingAssignmentId !== null) {
      return false;
    }
    setPendingAssignmentId(assignment.id);
    setFeedback(null);

    try {
      const updated = await updateFormTeacherAssignment(assignment.id, {
        is_portfolio: !assignment.is_portfolio,
      });
      if (inspectedAssignment?.id === assignment.id) {
        setInspectedAssignment(updated);
      }
      setFeedback({
        type: "success",
        title: "Portfolio responsibility updated",
        message: updated.is_portfolio
          ? "Teacher marked as active portfolio form teacher."
          : "Portfolio responsibility removed from this form teacher assignment.",
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Portfolio update failed",
        message: normalized.message,
      });
      return false;
    } finally {
      setPendingAssignmentId(null);
    }
  }

  async function handleToggleActive(assignment) {
    if (pendingAssignmentId !== null) {
      return false;
    }
    const nextActive = assignment.is_active === false;
    setPendingAssignmentId(assignment.id);
    setFeedback(null);

    try {
      const updated = await updateFormTeacherAssignment(assignment.id, {
        is_active: nextActive,
      });
      if (inspectedAssignment?.id === assignment.id) {
        setInspectedAssignment(updated);
      }
      setFeedback({
        type: "success",
        title: nextActive ? "Assignment reactivated" : "Assignment deactivated",
        message: nextActive
          ? "Form teacher assignment has been reactivated."
          : "Form teacher assignment has been deactivated.",
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Status update failed",
        message: normalized.message,
      });
      return false;
    } finally {
      setPendingAssignmentId(null);
    }
  }

  async function handleRemoveAssignment(assignment) {
    if (pendingAssignmentId !== null) {
      return false;
    }
    setPendingAssignmentId(assignment.id);
    setFeedback(null);

    try {
      const updated = await removeFormTeacherAssignment(assignment.id);
      if (inspectedAssignment?.id === assignment.id) {
        setInspectedAssignment(updated);
      }
      setFeedback({
        type: "success",
        title: "Form teacher assignment removed",
        message:
          "Assignment was soft-deleted (marked inactive) while preserving history.",
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Removal failed",
        message: normalized.message,
      });
      return false;
    } finally {
      setPendingAssignmentId(null);
    }
  }

  return (
    <TeacherAssignmentsShell
      authContext={authContext}
      sectionTitle="Form Teacher Assignments"
      sectionDescription="Assign teachers to classes per term, manage portfolio responsibility, and update assignment status."
    >
      {!authContext.canAssignFormTeachers ? (
        <FormError
          variant="error"
          title="Form teacher permission required"
          message="Your role does not hold assign_form_teachers permission for this school."
        />
      ) : (
        <FormTeacherAssignments
          sessions={loaderData.sessions}
          selectedSession={loaderData.selectedSession}
          terms={loaderData.terms}
          selectedTerm={loaderData.selectedTerm}
          classes={loaderData.classes}
          selectedClass={loaderData.selectedClass}
          teachers={loaderData.teachers}
          filterTeacherId={loaderData.filterTeacherId || ""}
          statusFilter={loaderData.statusFilter || "all"}
          assignments={loaderData.assignments}
          inspectedAssignment={inspectedAssignment}
          errorMessage={loaderData.errorMessage || ""}
          teachersError={loaderData.teachersError || ""}
          createError={createError}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isCreating={isCreating}
          pendingAssignmentId={pendingAssignmentId}
          isInspecting={isInspecting}
          feedback={feedback}
          onSelectSession={(sessionId) =>
            updateParams({ sessionId, termId: "", classId: "" })
          }
          onSelectTerm={(termId) => updateParams({ termId })}
          onSelectClass={(classId) => updateParams({ classId })}
          onFilterTeacherChange={(filterTeacherId) =>
            updateParams({ filterTeacherId })
          }
          onStatusFilterChange={(isActive) =>
            updateParams({ is_active: isActive === "all" ? "" : isActive })
          }
          onCreateAssignment={handleCreateAssignment}
          onInspectAssignment={handleInspectAssignment}
          onCloseInspection={() => setInspectedAssignment(null)}
          onTogglePortfolio={handleTogglePortfolio}
          onToggleActive={handleToggleActive}
          onRemoveAssignment={handleRemoveAssignment}
          onRetry={() => {
            setFeedback(null);
            revalidator.revalidate();
          }}
        />
      )}
    </TeacherAssignmentsShell>
  );
}
