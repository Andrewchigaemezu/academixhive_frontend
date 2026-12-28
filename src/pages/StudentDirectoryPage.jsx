import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useLocation,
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
  bulkDeactivateStudents,
  bulkReactivateStudents,
  deactivateStudent,
  formatStudentFullName,
  listStudents,
  reactivateStudent,
  resolveStudentAuthContext,
} from "../api/studentsApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import StudentDirectory from "../components/StudentManagement/StudentDirectory";
import StudentManagementShell from "../components/StudentManagement/StudentManagementShell";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyDirectoryPayload(loadedSchoolId = null, errorMessage = "") {
  return {
    loadedSchoolId,
    teacherFormAssignments: null,
    sessions: [],
    selectedSessionId: "",
    terms: [],
    selectedTermId: "",
    classes: [],
    selectedClassId: "",
    statusFilter: "true",
    students: [],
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
      return emptyDirectoryPayload();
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

    if (!authCtx.canViewStudents || !authCtx.targetSchoolId) {
      return {
        ...emptyDirectoryPayload(authCtx.targetSchoolId),
        teacherFormAssignments,
      };
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    const url = new URL(request.url);
    const reqSessionId = (url.searchParams.get("sessionId") || "").trim();
    const reqTermId = (url.searchParams.get("termId") || "").trim();
    const reqClassId = (url.searchParams.get("classId") || "").trim();
    const rawStatus = (url.searchParams.get("is_active") || "true")
      .trim()
      .toLowerCase();

    const statusFilter = authCtx.canViewInactiveStudents
      ? rawStatus === "false" || rawStatus === "all"
        ? rawStatus
        : "true"
      : "true";

    const sessionsList = await getAcademicSessions({
      schoolId: schoolParam,
      signal: request.signal,
    });
    const safeSessions = Array.isArray(sessionsList) ? sessionsList : [];

    const matchedSession = safeSessions.find(
      (s) => String(s.id) === reqSessionId
    );
    const selectedSessionId = matchedSession ? String(matchedSession.id) : "";

    let safeTerms = [];
    let safeClasses = [];

    if (selectedSessionId) {
      const [termsList, classesList] = await Promise.all([
        getAcademicTerms(Number(selectedSessionId), {
          signal: request.signal,
        }),
        getAcademicClasses({
          academicSessionId: Number(selectedSessionId),
          schoolId: schoolParam,
          signal: request.signal,
        }),
      ]);
      safeTerms = Array.isArray(termsList) ? termsList : [];
      safeClasses = Array.isArray(classesList) ? classesList : [];
    }

    const matchedTerm = safeTerms.find((t) => String(t.id) === reqTermId);
    const selectedTermId = matchedTerm ? String(matchedTerm.id) : "";

    const matchedClass = safeClasses.find((c) => String(c.id) === reqClassId);
    const selectedClassId = matchedClass ? String(matchedClass.id) : "";

    const studentsList = await listStudents({
      schoolId: schoolParam,
      academicSessionId: selectedSessionId
        ? Number(selectedSessionId)
        : undefined,
      academicTermId: selectedTermId ? Number(selectedTermId) : undefined,
      schoolClassId: selectedClassId ? Number(selectedClassId) : undefined,
      isActive: statusFilter,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      teacherFormAssignments,
      sessions: safeSessions,
      selectedSessionId,
      terms: safeTerms,
      selectedTermId,
      classes: safeClasses,
      selectedClassId,
      statusFilter,
      students: Array.isArray(studentsList) ? studentsList : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return emptyDirectoryPayload();
    }
    return emptyDirectoryPayload(
      null,
      normalized.message || "Unable to load student directory."
    );
  }
}

export default function StudentDirectoryPage() {
  const loaderData = useLoaderData() || {};
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();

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

  const [pendingStudentId, setPendingStudentId] = useState(null);
  const [isBulkMutating, setIsBulkMutating] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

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
    navigation.location?.pathname === "/dashboard/students";
  const isRefreshing = revalidator.state === "loading";

  const displayedFeedback = actionFeedback || location.state?.feedback || null;

  function updateParams(changes) {
    setActionFeedback(null);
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

  async function handleToggleSingleStatus(student) {
    if (!student?.id || pendingStudentId !== null || isBulkMutating) {
      return false;
    }

    const currentlyActive = student.is_active !== false;
    setPendingStudentId(student.id);
    setActionFeedback(null);

    try {
      const updated = currentlyActive
        ? await deactivateStudent(student.id)
        : await reactivateStudent(student.id);

      setActionFeedback({
        type: "success",
        title: currentlyActive ? "Student deactivated" : "Student reactivated",
        message: `${formatStudentFullName(updated)} (${
          updated.registration_number
        }) is now ${currentlyActive ? "inactive" : "active"}.`,
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setActionFeedback({
        type: "error",
        title: currentlyActive
          ? "Failed to deactivate student"
          : "Failed to reactivate student",
        message: normalized.message,
      });
      return false;
    } finally {
      setPendingStudentId(null);
    }
  }

  async function handleBulkAction(type, studentIds) {
    if (isBulkMutating || !Array.isArray(studentIds) || studentIds.length === 0) {
      return false;
    }

    setIsBulkMutating(true);
    setActionFeedback(null);

    try {
      const payload = {
        student_ids: studentIds,
        ...(authContext.isSuperAdmin && authContext.targetSchoolId
          ? { school_id: authContext.targetSchoolId }
          : {}),
      };

      const updated =
        type === "deactivate"
          ? await bulkDeactivateStudents(payload)
          : await bulkReactivateStudents(payload);

      setActionFeedback({
        type: "success",
        title:
          type === "deactivate"
            ? "Bulk deactivation completed"
            : "Bulk reactivation completed",
        message: `Updated ${updated.length} student record(s).`,
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setActionFeedback({
        type: "error",
        title:
          type === "deactivate"
            ? "Bulk deactivation failed"
            : "Bulk reactivation failed",
        message: normalized.message,
      });
      return false;
    } finally {
      setIsBulkMutating(false);
    }
  }

  return (
    <StudentManagementShell
      authContext={authContext}
      sectionTitle="Student Directory"
      sectionDescription="Browse student records, filter by academic placement or status, and run authorized status actions."
    >
      <StudentDirectory
        authContext={authContext}
        students={loaderData.students}
        sessions={loaderData.sessions}
        selectedSessionId={loaderData.selectedSessionId || ""}
        terms={loaderData.terms}
        selectedTermId={loaderData.selectedTermId || ""}
        classes={loaderData.classes}
        selectedClassId={loaderData.selectedClassId || ""}
        statusFilter={loaderData.statusFilter || "true"}
        errorMessage={loaderData.errorMessage || ""}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        pendingStudentId={pendingStudentId}
        isBulkMutating={isBulkMutating}
        feedback={displayedFeedback}
        onSessionChange={(sessionId) =>
          updateParams({ sessionId, termId: "", classId: "" })
        }
        onTermChange={(termId) => updateParams({ termId })}
        onClassChange={(classId) => updateParams({ classId })}
        onStatusChange={(isActive) =>
          updateParams({ is_active: isActive === "true" ? "" : isActive })
        }
        onClearServerFilters={() =>
          updateParams({ sessionId: "", termId: "", classId: "", is_active: "" })
        }
        onToggleSingleStatus={handleToggleSingleStatus}
        onBulkDeactivate={(ids) => handleBulkAction("deactivate", ids)}
        onBulkReactivate={(ids) => handleBulkAction("reactivate", ids)}
        onRetry={() => {
          setActionFeedback(null);
          revalidator.revalidate();
        }}
      />
    </StudentManagementShell>
  );
}
