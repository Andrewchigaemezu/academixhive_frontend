import { useEffect, useRef } from "react";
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
  listFormTeachersByTeacher,
  listFormTeachersForClassTerm,
  listSubjectTeacherAssignments,
  listTeachers,
  resolveTeacherAssignmentAuthContext,
} from "../api/teacherAssignmentsApi";
import store from "../app/store";
import AssignmentOverview from "../components/TeacherAssignments/AssignmentOverview";
import TeacherAssignmentsShell from "../components/TeacherAssignments/TeacherAssignmentsShell";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyOverviewPayload(loadedSchoolId = null, errorMessage = "") {
  return {
    loadedSchoolId,
    sessions: [],
    selectedSession: null,
    terms: [],
    selectedTerm: null,
    classes: [],
    selectedClassId: "",
    teachers: [],
    selectedTeacherId: "",
    statusFilter: "all",
    formAssignments: [],
    subjectAssignments: [],
    teachersNotice: "",
    errorMessage,
  };
}

function parseBoolFilter(raw) {
  if (raw === "true") {
    return true;
  }
  if (raw === "false") {
    return false;
  }
  return undefined;
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return emptyOverviewPayload();
    }

    const state = store.getState();
    const authCtx = resolveTeacherAssignmentAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canAccessTeacherAssignments || !authCtx.targetSchoolId) {
      return emptyOverviewPayload(authCtx.targetSchoolId);
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    let teachersList = [];
    let teachersNotice = "";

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
        return emptyOverviewPayload();
      }
      teachersNotice =
        tErr.status === 403
          ? "Teacher names could not be loaded because GET /api/teachers requires assign_subject_teachers permission on the backend."
          : tErr.message || "Unable to load school teacher directory.";
    }

    const safeSessions = Array.isArray(sessionsRes.value)
      ? sessionsRes.value
      : [];

    if (safeSessions.length === 0) {
      return {
        ...emptyOverviewPayload(authCtx.targetSchoolId),
        teachers: teachersList,
        teachersNotice,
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

    const rawClassId = (url.searchParams.get("classId") || "").trim();
    const selectedClass = safeClasses.find((c) => String(c.id) === rawClassId);
    const selectedClassId = selectedClass ? String(selectedClass.id) : "";

    const rawTeacherId = (url.searchParams.get("teacherId") || "").trim();
    const selectedTeacher = teachersList.find(
      (t) => String(t.id) === rawTeacherId
    );
    const selectedTeacherId = selectedTeacher
      ? String(selectedTeacher.id)
      : "";

    const rawStatus = (url.searchParams.get("is_active") || "all")
      .trim()
      .toLowerCase();
    const statusFilter =
      rawStatus === "true" || rawStatus === "false" ? rawStatus : "all";
    const isActiveBool = parseBoolFilter(statusFilter);

    let formAssignments = [];
    let subjectAssignments = [];

    const tasks = [];

    if (authCtx.canAssignFormTeachers && selectedTerm?.id) {
      if (selectedTeacherId) {
        tasks.push(
          listFormTeachersByTeacher({
            teacherId: Number(selectedTeacherId),
            isActive: isActiveBool,
            signal: request.signal,
          }).then((rows) => {
            formAssignments = rows.filter(
              (a) =>
                a.academic_term_id === selectedTerm.id &&
                (!selectedClassId ||
                  String(a.school_class_id) === selectedClassId)
            );
          })
        );
      } else if (selectedClassId) {
        tasks.push(
          listFormTeachersForClassTerm({
            schoolClassId: Number(selectedClassId),
            academicTermId: selectedTerm.id,
            isActive: isActiveBool,
            signal: request.signal,
          }).then((rows) => {
            formAssignments = rows;
          })
        );
      } else if (safeClasses.length > 0) {
        tasks.push(
          Promise.all(
            safeClasses.map((cls) =>
              listFormTeachersForClassTerm({
                schoolClassId: cls.id,
                academicTermId: selectedTerm.id,
                isActive: isActiveBool,
                signal: request.signal,
              })
            )
          ).then((perClass) => {
            const dedup = new Map();
            for (const list of perClass) {
              for (const row of list) {
                dedup.set(row.id, row);
              }
            }
            formAssignments = Array.from(dedup.values());
          })
        );
      }
    }

    if (
      authCtx.canAssignSubjectTeachers &&
      (selectedTerm?.id || selectedClassId || selectedTeacherId)
    ) {
      tasks.push(
        listSubjectTeacherAssignments({
          academicTermId: selectedTerm?.id,
          schoolClassId: selectedClassId ? Number(selectedClassId) : undefined,
          teacherId: selectedTeacherId ? Number(selectedTeacherId) : undefined,
          isActive: isActiveBool,
          signal: request.signal,
        }).then((rows) => {
          subjectAssignments = rows;
        })
      );
    }

    await Promise.all(tasks);

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: safeSessions,
      selectedSession,
      terms: safeTerms,
      selectedTerm,
      classes: safeClasses,
      selectedClassId,
      teachers: teachersList,
      selectedTeacherId,
      statusFilter,
      formAssignments,
      subjectAssignments,
      teachersNotice,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return emptyOverviewPayload();
    }
    return emptyOverviewPayload(
      null,
      normalized.message || "Unable to load teacher assignment overview."
    );
  }
}

export default function TeacherAssignmentOverviewPage() {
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
    navigation.location?.pathname === "/dashboard/teacher-assignments";
  const isRefreshing = revalidator.state === "loading";

  function updateParam(key, value, resetDependent = false) {
    const next = new URLSearchParams(searchParams);
    if (resetDependent) {
      next.delete("termId");
      next.delete("classId");
    }
    if (value) {
      next.set(key, String(value));
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  return (
    <TeacherAssignmentsShell
      authContext={authContext}
      sectionTitle="Teacher Assignment Overview"
      sectionDescription="Review active and inactive form teacher and subject teacher assignments across your school's terms and classes."
    >
      <AssignmentOverview
        authContext={authContext}
        sessions={loaderData.sessions}
        selectedSession={loaderData.selectedSession}
        terms={loaderData.terms}
        selectedTerm={loaderData.selectedTerm}
        classes={loaderData.classes}
        selectedClassId={loaderData.selectedClassId || ""}
        teachers={loaderData.teachers}
        selectedTeacherId={loaderData.selectedTeacherId || ""}
        statusFilter={loaderData.statusFilter || "all"}
        formAssignments={loaderData.formAssignments}
        subjectAssignments={loaderData.subjectAssignments}
        teachersNotice={loaderData.teachersNotice || ""}
        errorMessage={loaderData.errorMessage || ""}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        onSelectSession={(sessionId) => updateParam("sessionId", sessionId, true)}
        onSelectTerm={(termId) => updateParam("termId", termId)}
        onSelectClass={(classId) => updateParam("classId", classId)}
        onSelectTeacher={(teacherId) => updateParam("teacherId", teacherId)}
        onSelectStatus={(status) =>
          updateParam("is_active", status === "all" ? "" : status)
        }
        onClearFilters={() => {
          const next = new URLSearchParams();
          if (loaderData.selectedSession?.id) {
            next.set("sessionId", String(loaderData.selectedSession.id));
          }
          setSearchParams(next);
        }}
        onRefresh={() => revalidator.revalidate()}
      />
    </TeacherAssignmentsShell>
  );
}
