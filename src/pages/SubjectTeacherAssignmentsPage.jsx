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
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  createSubjectTeacherAssignment,
  getSubjectTeacherAssignment,
  listSubjectTeacherAssignments,
  listTeachers,
  reassignSubjectTeacher,
  removeSubjectTeacherAssignment,
  resolveTeacherAssignmentAuthContext,
  updateSubjectTeacherAssignmentStatus,
} from "../api/teacherAssignmentsApi";
import store from "../app/store";
import FormError from "../components/shared/FormError";
import SubjectTeacherAssignments from "../components/TeacherAssignments/SubjectTeacherAssignments";
import TeacherAssignmentsShell from "../components/TeacherAssignments/TeacherAssignmentsShell";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptySubjectTeacherPayload(loadedSchoolId = null, errorMessage = "") {
  return {
    loadedSchoolId,
    sessions: [],
    selectedSession: null,
    terms: [],
    selectedTerm: null,
    classes: [],
    selectedClass: null,
    subjects: [],
    teachers: [],
    activeOfferings: [],
    offeringsError: "",
    filterClassId: "",
    filterSubjectId: "",
    filterTermId: "",
    filterTeacherId: "",
    filterStatus: "all",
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
      return emptySubjectTeacherPayload();
    }

    const state = store.getState();
    const authCtx = resolveTeacherAssignmentAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canAssignSubjectTeachers || !authCtx.targetSchoolId) {
      return emptySubjectTeacherPayload(authCtx.targetSchoolId);
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    const [sessionsList, subjectsList, teachersList] = await Promise.all([
      getAcademicSessions({ schoolId: schoolParam, signal: request.signal }),
      getSubjects({ schoolId: schoolParam, signal: request.signal }),
      listTeachers({ schoolId: schoolParam, signal: request.signal }),
    ]);

    const safeSessions = Array.isArray(sessionsList) ? sessionsList : [];
    const safeSubjects = Array.isArray(subjectsList) ? subjectsList : [];
    const safeTeachers = Array.isArray(teachersList) ? teachersList : [];

    if (safeSessions.length === 0) {
      return {
        ...emptySubjectTeacherPayload(authCtx.targetSchoolId),
        subjects: safeSubjects,
        teachers: safeTeachers,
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

    const reqFormTermId = Number(url.searchParams.get("formTermId"));
    const selectedTerm =
      safeTerms.find((t) => t.id === reqFormTermId) ||
      safeTerms.find((t) => t.is_active) ||
      safeTerms[0] ||
      null;

    const reqFormClassId = Number(url.searchParams.get("formClassId"));
    const selectedClass =
      safeClasses.find((c) => c.id === reqFormClassId) ||
      safeClasses[0] ||
      null;

    let activeOfferings = [];
    let offeringsError = "";
    if (selectedClass?.id && selectedTerm?.id) {
      try {
        const offerings = await getClassSubjectOfferings({
          schoolClassId: selectedClass.id,
          academicTermId: selectedTerm.id,
          isActive: true,
          signal: request.signal,
        });
        activeOfferings = Array.isArray(offerings) ? offerings : [];
      } catch (err) {
        const norm = normalizeApiError(err);
        if (norm.isCanceled) {
          return emptySubjectTeacherPayload();
        }
        offeringsError = norm.message || "Unable to load class subject offerings.";
      }
    }

    const rawFilterTerm = (url.searchParams.get("termId") || "").trim();
    const rawFilterClass = (url.searchParams.get("classId") || "").trim();
    const rawFilterSubject = (url.searchParams.get("subjectId") || "").trim();
    const rawFilterTeacher = (url.searchParams.get("teacherId") || "").trim();
    const rawStatus = (url.searchParams.get("isActive") || "all")
      .trim()
      .toLowerCase();

    const filterTermId = safeTerms.some((t) => String(t.id) === rawFilterTerm)
      ? rawFilterTerm
      : "";
    const filterClassId = safeClasses.some((c) => String(c.id) === rawFilterClass)
      ? rawFilterClass
      : "";
    const filterSubjectId = safeSubjects.some(
      (s) => String(s.id) === rawFilterSubject
    )
      ? rawFilterSubject
      : "";
    const filterTeacherId = safeTeachers.some(
      (t) => String(t.id) === rawFilterTeacher
    )
      ? rawFilterTeacher
      : "";
    const filterStatus =
      rawStatus === "true" || rawStatus === "false" ? rawStatus : "all";
    const isActiveBool =
      filterStatus === "true"
        ? true
        : filterStatus === "false"
          ? false
          : undefined;

    let assignments = [];
    const hasExplicitScopeFilter = Boolean(
      filterTermId || filterClassId || filterSubjectId || filterTeacherId
    );

    if (authCtx.isSuperAdmin && !hasExplicitScopeFilter) {
      if (safeTerms.length > 0) {
        const perTerm = await Promise.all(
          safeTerms.map((term) =>
            listSubjectTeacherAssignments({
              academicTermId: term.id,
              isActive: isActiveBool,
              signal: request.signal,
            })
          )
        );
        const dedup = new Map();
        for (const list of perTerm) {
          for (const row of list) {
            dedup.set(row.id, row);
          }
        }
        assignments = Array.from(dedup.values());
      }
    } else {
      assignments = await listSubjectTeacherAssignments({
        academicTermId: filterTermId ? Number(filterTermId) : undefined,
        schoolClassId: filterClassId ? Number(filterClassId) : undefined,
        subjectId: filterSubjectId ? Number(filterSubjectId) : undefined,
        teacherId: filterTeacherId ? Number(filterTeacherId) : undefined,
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
      subjects: safeSubjects,
      teachers: safeTeachers,
      activeOfferings,
      offeringsError,
      filterClassId,
      filterSubjectId,
      filterTermId,
      filterTeacherId,
      filterStatus,
      assignments,
      teachersError: "",
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return emptySubjectTeacherPayload();
    }
    return emptySubjectTeacherPayload(
      null,
      normalized.message || "Unable to load subject teacher assignments."
    );
  }
}

export default function SubjectTeacherAssignmentsPage() {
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
  const [isReassigning, setIsReassigning] = useState(false);
  const [reassignError, setReassignError] = useState("");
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
      "/dashboard/teacher-assignments/subject-teachers";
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
      await createSubjectTeacherAssignment(payload);
      setFeedback({
        type: "success",
        title: "Subject teacher assigned",
        message: "Subject teacher assignment saved successfully.",
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setCreateError(
        normalized.message || "Unable to create subject teacher assignment."
      );
      return false;
    } finally {
      setIsCreating(false);
    }
  }

  async function handleInspectAssignment(assignmentId) {
    setFeedback(null);
    try {
      const detail = await getSubjectTeacherAssignment(assignmentId);
      setInspectedAssignment(detail);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Unable to load assignment details",
        message: normalized.message,
      });
    }
  }

  async function handleReassignTeacher(assignmentId, newTeacherId) {
    if (isReassigning) {
      return false;
    }
    setIsReassigning(true);
    setReassignError("");
    setFeedback(null);

    try {
      const newAssignment = await reassignSubjectTeacher(
        assignmentId,
        newTeacherId
      );
      if (inspectedAssignment?.id === assignmentId) {
        setInspectedAssignment(newAssignment);
      }
      setFeedback({
        type: "success",
        title: "Subject teacher reassigned",
        message:
          "A new active assignment was created for the new teacher while the previous assignment was preserved as inactive history.",
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setReassignError(
        normalized.message || "Unable to reassign subject teacher."
      );
      return false;
    } finally {
      setIsReassigning(false);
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
      const updated = await updateSubjectTeacherAssignmentStatus(
        assignment.id,
        nextActive
      );
      if (inspectedAssignment?.id === assignment.id) {
        setInspectedAssignment(updated);
      }
      setFeedback({
        type: "success",
        title: nextActive ? "Assignment reactivated" : "Assignment deactivated",
        message: nextActive
          ? "Subject teacher assignment is now active."
          : "Subject teacher assignment has been deactivated.",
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
      const updated = await removeSubjectTeacherAssignment(assignment.id);
      if (inspectedAssignment?.id === assignment.id) {
        setInspectedAssignment(updated);
      }
      setFeedback({
        type: "success",
        title: "Subject teacher assignment removed",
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
      sectionTitle="Subject Teacher Assignments"
      sectionDescription="Assign active teachers to active class subject offerings, reassign teaching duties with history tracking, and manage status."
    >
      {!authContext.canAssignSubjectTeachers ? (
        <FormError
          variant="error"
          title="Subject teacher permission required"
          message="Your role does not hold assign_subject_teachers permission for this school."
        />
      ) : (
        <SubjectTeacherAssignments
          sessions={loaderData.sessions}
          selectedSession={loaderData.selectedSession}
          terms={loaderData.terms}
          selectedTerm={loaderData.selectedTerm}
          classes={loaderData.classes}
          selectedClass={loaderData.selectedClass}
          subjects={loaderData.subjects}
          teachers={loaderData.teachers}
          activeOfferings={loaderData.activeOfferings}
          loadingOfferings={isLoading || isRefreshing}
          offeringsError={loaderData.offeringsError || ""}
          filterClassId={loaderData.filterClassId || ""}
          filterSubjectId={loaderData.filterSubjectId || ""}
          filterTermId={loaderData.filterTermId || ""}
          filterTeacherId={loaderData.filterTeacherId || ""}
          filterStatus={loaderData.filterStatus || "all"}
          assignments={loaderData.assignments}
          inspectedAssignment={inspectedAssignment}
          errorMessage={loaderData.errorMessage || ""}
          teachersError={loaderData.teachersError || ""}
          createError={createError}
          reassignError={reassignError}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isCreating={isCreating}
          pendingAssignmentId={pendingAssignmentId}
          isReassigning={isReassigning}
          feedback={feedback}
          onFormSessionChange={(sessionId) =>
            updateParams({
              sessionId,
              formTermId: "",
              formClassId: "",
              termId: "",
              classId: "",
            })
          }
          onFormTermChange={(formTermId) => updateParams({ formTermId })}
          onFormClassChange={(formClassId) => updateParams({ formClassId })}
          onFilterChange={(key, value) =>
            updateParams({
              [key]: key === "isActive" && value === "all" ? "" : value,
            })
          }
          onClearFilters={() =>
            updateParams({
              termId: "",
              classId: "",
              subjectId: "",
              teacherId: "",
              isActive: "",
            })
          }
          onCreateAssignment={handleCreateAssignment}
          onInspectAssignment={handleInspectAssignment}
          onCloseInspection={() => setInspectedAssignment(null)}
          onReassignTeacher={handleReassignTeacher}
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
