import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
  getSubjects,
} from "./academicSetupApi";
import { normalizeApiError } from "./apiClient";
import { getResultConfiguration } from "./resultConfigurationApi";
import { listComputationRuns, RESULT_RUN_STATUSES } from "./resultsApi";
import { getSchoolById } from "./schoolsApi";
import {
  getScoreEntrySuspensionStatus,
  getScoreSheet,
  listScoreEntrySuspensions,
} from "./scoreEntryApi";
import { listStaff } from "./staffApi";
import { listStudents } from "./studentsApi";
import { getMyTeachingAssignments } from "./teacherAssignmentsApi";

export const DASHBOARD_ROLE_PRECEDENCE = [
  "SUPER_ADMIN",
  "PRINCIPAL",
  "ICT_ADMIN",
  "TEACHER",
];

export const MAX_TEACHER_SCORE_SHEET_PROBES = 8;
export const MAX_TEACHER_SUSPENSION_PROBES = 6;
export const MAX_FORM_CLASS_PROBES = 6;
export const DASHBOARD_CONCURRENCY_LIMIT = 3;

export function formatDashboardDateLabel(dateValue = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(dateValue);
  } catch {
    return dateValue.toDateString();
  }
}

function extractRoleName(entry) {
  if (typeof entry === "string") {
    return entry.trim().toUpperCase();
  }
  if (entry && typeof entry === "object") {
    const raw = entry.name ?? entry.role ?? "";
    return typeof raw === "string" ? raw.trim().toUpperCase() : "";
  }
  return "";
}

function extractPermissionName(entry) {
  if (typeof entry === "string") {
    return entry.trim();
  }
  if (entry && typeof entry === "object") {
    const raw = entry.name ?? entry.permission ?? "";
    return typeof raw === "string" ? raw.trim() : "";
  }
  return "";
}

export function normalizeUserRolesList(user, reduxRoles = []) {
  const rawList =
    Array.isArray(reduxRoles) && reduxRoles.length > 0
      ? reduxRoles
      : Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : user?.role
          ? [user.role]
          : [];
  return rawList.map(extractRoleName).filter(Boolean);
}

export function normalizeUserPermissionsList(user, reduxPermissions = []) {
  const rawList =
    Array.isArray(reduxPermissions) && reduxPermissions.length > 0
      ? reduxPermissions
      : Array.isArray(user?.permissions)
        ? user.permissions
        : [];
  return rawList.map(extractPermissionName).filter(Boolean);
}

/**
 * Resolves the authoritative primary dashboard role using fixed precedence:
 * 1. SUPER_ADMIN (platform-level: school_id == null)
 * 2. PRINCIPAL
 * 3. ICT_ADMIN
 * 4. TEACHER
 */
export function resolvePrimaryDashboardRole(
  user,
  reduxRoles = []
) {
  if (!user) {
    return null;
  }

  const roles = normalizeUserRolesList(user, reduxRoles);
  const isPlatformSuperAdmin =
    roles.includes("SUPER_ADMIN") &&
    (user.school_id === null || user.school_id === undefined);

  if (isPlatformSuperAdmin) {
    return "SUPER_ADMIN";
  }
  if (roles.includes("PRINCIPAL")) {
    return "PRINCIPAL";
  }
  if (roles.includes("ICT_ADMIN")) {
    return "ICT_ADMIN";
  }
  if (roles.includes("TEACHER")) {
    return "TEACHER";
  }
  return null;
}

function readSettledResult(settled, fallbackWarning, warnings) {
  if (!settled) {
    return { ok: false, data: null };
  }
  if (settled.status === "fulfilled") {
    return { ok: true, data: settled.value };
  }
  const normalized = normalizeApiError(settled.reason);
  if (!normalized.isCanceled && warnings) {
    warnings.push(normalized.message || fallbackWarning);
  }
  return { ok: false, data: null, error: normalized };
}

function pickActiveOrLatestSession(sessions = []) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return null;
  }
  return sessions.find((s) => s?.is_active === true) || sessions[0] || null;
}

function pickActiveOrLatestTerm(terms = []) {
  if (!Array.isArray(terms) || terms.length === 0) {
    return null;
  }
  return terms.find((t) => t?.is_active === true) || terms[0] || null;
}

function staffMemberHasRole(member, roleName) {
  if (!member) {
    return false;
  }
  if (Array.isArray(member.roles) && member.roles.includes(roleName)) {
    return true;
  }
  return member.role === roleName;
}

function summarizeComputationRuns(runs = [], activeSessionId = null, activeTermId = null) {
  const safeRuns = Array.isArray(runs) ? runs : [];
  const activeRuns = safeRuns.filter((r) => r?.is_active === true);
  const scopedRuns = activeTermId
    ? activeRuns.filter((r) => r?.academic_term_id === activeTermId)
    : activeSessionId
      ? activeRuns.filter((r) => r?.academic_session_id === activeSessionId)
      : activeRuns;

  const publishedCount = scopedRuns.filter(
    (r) => r?.status === RESULT_RUN_STATUSES.PUBLISHED
  ).length;
  const computedCount = scopedRuns.filter(
    (r) => r?.status === RESULT_RUN_STATUSES.COMPUTED
  ).length;
  const unlockedCount = scopedRuns.filter(
    (r) => r?.status === RESULT_RUN_STATUSES.UNLOCKED
  ).length;

  return {
    totalRunsCount: safeRuns.length,
    activeScopedCount: scopedRuns.length,
    publishedCount,
    computedCount,
    unlockedCount,
    recentRuns: safeRuns.slice(0, 5),
  };
}

function summarizeSchoolStudents(students = []) {
  const safe = Array.isArray(students) ? students : [];
  const activeCount = safe.filter((s) => s?.is_active === true).length;
  const inactiveCount = safe.filter((s) => s?.is_active === false).length;
  return {
    totalCount: safe.length,
    activeCount,
    inactiveCount,
  };
}

function summarizeSchoolStaff(staff = []) {
  const safe = Array.isArray(staff) ? staff : [];
  const teachers = safe.filter((m) => staffMemberHasRole(m, "TEACHER"));
  const ictAdmins = safe.filter((m) => staffMemberHasRole(m, "ICT_ADMIN"));
  const principals = safe.filter((m) => staffMemberHasRole(m, "PRINCIPAL"));

  return {
    totalStaffCount: safe.length,
    activeStaffCount: safe.filter((m) => m?.is_active === true).length,
    inactiveStaffCount: safe.filter((m) => m?.is_active === false).length,
    totalTeachersCount: teachers.length,
    activeTeachersCount: teachers.filter((m) => m?.is_active === true).length,
    inactiveTeachersCount: teachers.filter((m) => m?.is_active === false).length,
    ictAdminCount: ictAdmins.filter((m) => m?.is_active === true).length,
    principalCount: principals.filter((m) => m?.is_active === true).length,
  };
}

async function runBoundedPool(items, concurrency, worker, signal) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function next() {
    while (nextIndex < items.length) {
      if (signal?.aborted) {
        return;
      }
      const currentIdx = nextIndex++;
      try {
        results[currentIdx] = {
          status: "fulfilled",
          value: await worker(items[currentIdx], currentIdx),
        };
      } catch (err) {
        results[currentIdx] = {
          status: "rejected",
          reason: err,
        };
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => next()
  );
  await Promise.all(workers);
  return results;
}

// =============================================================================
// Shared School Admin Loader Helper (PRINCIPAL & ICT_ADMIN)
// =============================================================================

async function loadSchoolAdminBaseData({
  user,
  permissions = [],
  signal,
}) {
  const permSet = new Set(permissions);
  const warnings = [];
  const schoolId = user?.school_id ?? null;

  const canSchoolProfile = Boolean(schoolId && permSet.has("manage_school"));
  const canSessions = permSet.has("manage_academic_sessions");
  const canClasses = permSet.has("manage_classes");
  const canSubjects = permSet.has("manage_subjects");
  const canStudents = permSet.has("view_students");
  const canStaff = permSet.has("view_users") || permSet.has("manage_users");
  const canResultConfig = permSet.has("manage_result_settings");
  const canSuspensions = permSet.has("manage_score_entry_suspension");
  const canResults = permSet.has("view_results");

  const [
    schoolRes,
    sessionsRes,
    studentsRes,
    staffRes,
    subjectsRes,
    resultConfigRes,
    suspensionsRes,
    runsRes,
  ] = await Promise.allSettled([
    canSchoolProfile ? getSchoolById(schoolId, { signal }) : Promise.resolve(user?.school || null),
    canSessions ? getAcademicSessions({ signal }) : Promise.resolve(null),
    canStudents ? listStudents({ isActive: "all", signal }) : Promise.resolve(null),
    canStaff ? listStaff({ isActive: "all", signal }) : Promise.resolve(null),
    canSubjects ? getSubjects({ signal }) : Promise.resolve(null),
    canResultConfig ? getResultConfiguration({ signal }) : Promise.resolve(null),
    canSuspensions ? listScoreEntrySuspensions({ isActive: true, signal }) : Promise.resolve(null),
    canResults ? listComputationRuns({ signal }) : Promise.resolve(null),
  ]);

  if (signal?.aborted) {
    return null;
  }

  const schoolOut = readSettledResult(schoolRes, "School profile unavailable.", warnings);
  const sessionsOut = readSettledResult(sessionsRes, "Academic sessions could not be loaded.", warnings);
  const studentsOut = readSettledResult(studentsRes, "Student records could not be loaded.", warnings);
  const staffOut = readSettledResult(staffRes, "Staff records could not be loaded.", warnings);
  const subjectsOut = readSettledResult(subjectsRes, "Subjects catalog could not be loaded.", warnings);
  const resultConfigOut = readSettledResult(resultConfigRes, "Result configuration could not be loaded.", warnings);
  const suspensionsOut = readSettledResult(suspensionsRes, "Score suspension status could not be loaded.", warnings);
  const runsOut = readSettledResult(runsRes, "Computation runs could not be loaded.", warnings);

  const sessions = Array.isArray(sessionsOut.data) ? sessionsOut.data : [];
  const activeSession = pickActiveOrLatestSession(sessions);

  let terms = [];
  let activeTerm = null;
  let classes = [];
  let termsAvailable = false;
  let classesAvailable = false;

  if (activeSession?.id) {
    const [termsRes, classesRes] = await Promise.allSettled([
      canSessions ? getAcademicTerms(activeSession.id, { signal }) : Promise.resolve(null),
      canClasses ? getAcademicClasses({ academicSessionId: activeSession.id, signal }) : Promise.resolve(null),
    ]);

    if (signal?.aborted) {
      return null;
    }

    const termsOut = readSettledResult(termsRes, "Academic terms could not be loaded.", warnings);
    const classesOut = readSettledResult(classesRes, "Classes for the active session could not be loaded.", warnings);

    if (termsOut.ok && Array.isArray(termsOut.data)) {
      terms = termsOut.data;
      termsAvailable = true;
      activeTerm = pickActiveOrLatestTerm(terms);
    }
    if (classesOut.ok && Array.isArray(classesOut.data)) {
      classes = classesOut.data;
      classesAvailable = true;
    }
  }

  const schoolProfile = schoolOut.data || user?.school || (schoolId ? { id: schoolId, name: `School #${schoolId}` } : null);
  const contextUnavailable = !schoolProfile && canSessions && !sessionsOut.ok;

  const studentSummary = studentsOut.ok && Array.isArray(studentsOut.data)
    ? summarizeSchoolStudents(studentsOut.data)
    : null;

  const staffSummary = staffOut.ok && Array.isArray(staffOut.data)
    ? summarizeSchoolStaff(staffOut.data)
    : null;

  const subjects = subjectsOut.ok && Array.isArray(subjectsOut.data) ? subjectsOut.data : [];
  const activeSuspensions = suspensionsOut.ok && Array.isArray(suspensionsOut.data)
    ? suspensionsOut.data.filter((s) => s?.is_active !== false)
    : null;

  const runsSummary = runsOut.ok && Array.isArray(runsOut.data)
    ? summarizeComputationRuns(runsOut.data, activeSession?.id ?? null, activeTerm?.id ?? null)
    : null;

  return {
    school: schoolProfile,
    sessions,
    sessionsAvailable: canSessions && sessionsOut.ok,
    activeSession,
    terms,
    termsAvailable: canSessions && (!activeSession || termsAvailable),
    activeTerm,
    classes,
    classesAvailable: canClasses && (!activeSession || classesAvailable),
    subjects,
    subjectsAvailable: canSubjects && subjectsOut.ok,
    studentSummary,
    staffSummary,
    resultConfig: resultConfigOut.ok ? resultConfigOut.data : null,
    resultConfigAvailable: canResultConfig && resultConfigOut.ok,
    activeSuspensions,
    suspensionsAvailable: canSuspensions && suspensionsOut.ok,
    runsSummary,
    runsAvailable: canResults && runsOut.ok,
    warnings,
    errorMessage: contextUnavailable
      ? "Unable to establish school academic context right now. Please retry."
      : "",
    generatedDateLabel: formatDashboardDateLabel(),
  };
}

export async function fetchPrincipalDashboardData({ user, permissions = [], signal }) {
  return loadSchoolAdminBaseData({ user, permissions, signal });
}

export async function fetchIctAdminDashboardData({ user, permissions = [], signal }) {
  const base = await loadSchoolAdminBaseData({ user, permissions, signal });
  if (!base) {
    return null;
  }

  const globalSuspended = Array.isArray(base.activeSuspensions)
    ? base.activeSuspensions.some((s) => s?.scope === "GLOBAL")
    : false;
  const classSuspensionCount = Array.isArray(base.activeSuspensions)
    ? base.activeSuspensions.filter((s) => s?.scope === "CLASS_TERM").length
    : 0;

  const checklist = [
    {
      key: "active_session",
      label: "Active Academic Session",
      ready: Boolean(base.activeSession?.is_active),
      detail: base.activeSession
        ? `${base.activeSession.name}${base.activeSession.is_active ? " (Active)" : " (Not active)"}`
        : base.sessionsAvailable
          ? "No academic session created yet"
          : "Status unavailable",
      available: base.sessionsAvailable,
      to: "/dashboard/academic/sessions",
    },
    {
      key: "active_term",
      label: "Active Academic Term",
      ready: Boolean(base.activeTerm?.is_active),
      detail: base.activeTerm
        ? `${base.activeTerm.name}${base.activeTerm.is_active ? " (Active)" : " (Not active)"}`
        : base.activeSession
          ? "No active term in current session"
          : "Requires an active session first",
      available: base.termsAvailable,
      to: "/dashboard/academic/terms",
    },
    {
      key: "classes",
      label: "Session Classes Configured",
      ready: base.classes.length > 0,
      detail: base.classesAvailable
        ? `${base.classes.length} class${base.classes.length === 1 ? "" : "es"} in ${base.activeSession?.name || "session"}`
        : "Status unavailable",
      available: base.classesAvailable,
      to: "/dashboard/academic/classes",
    },
    {
      key: "subjects",
      label: "School Subjects Catalogue",
      ready: base.subjects.length > 0,
      detail: base.subjectsAvailable
        ? `${base.subjects.length} subject${base.subjects.length === 1 ? "" : "s"} registered`
        : "Status unavailable",
      available: base.subjectsAvailable,
      to: "/dashboard/academic/subjects",
    },
    {
      key: "result_config",
      label: "Result Weights & Grading Scale",
      ready: Boolean(base.resultConfig?.is_configured),
      detail: base.resultConfigAvailable
        ? base.resultConfig?.is_configured
          ? `Configured (${base.resultConfig.ca_weight}% CA / ${base.resultConfig.exam_weight}% Exam)`
          : "Using system defaults — grading bands required"
        : "Status unavailable",
      available: base.resultConfigAvailable,
      to: "/dashboard/result-configuration",
    },
    {
      key: "suspensions",
      label: "Score Entry Access Status",
      ready: base.suspensionsAvailable && base.activeSuspensions?.length === 0,
      detail: !base.suspensionsAvailable
        ? "Status unavailable"
        : globalSuspended
          ? "Global score-entry suspension is currently ACTIVE"
          : classSuspensionCount > 0
            ? `${classSuspensionCount} class-term suspension${classSuspensionCount === 1 ? "" : "s"} active`
            : "Open (no active suspensions)",
      available: base.suspensionsAvailable,
      to: "/dashboard/scores/control",
    },
  ];

  return {
    ...base,
    checklist,
  };
}

// =============================================================================
// TEACHER Dashboard Data & Progressive Secondary Fetchers
// =============================================================================

export async function fetchTeacherDashboardData({ user, signal }) {
  const warnings = [];
  let assignmentsData;

  try {
    assignmentsData = await getMyTeachingAssignments({ signal });
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return null;
    }
    return {
      teacher: user || null,
      school: user?.school || null,
      formAssignments: [],
      subjectAssignments: [],
      formClassStats: [],
      assignmentsAvailable: false,
      errorMessage:
        normalized.message ||
        "Unable to load your teaching assignments right now.",
      warnings: [],
      generatedDateLabel: formatDashboardDateLabel(),
    };
  }

  if (signal?.aborted) {
    return null;
  }

  const formAssignments = Array.isArray(assignmentsData?.form_teacher_assignments)
    ? assignmentsData.form_teacher_assignments
    : [];
  const subjectAssignments = Array.isArray(
    assignmentsData?.subject_teacher_assignments
  )
    ? assignmentsData.subject_teacher_assignments
    : [];

  // Build unique active academic sessions and terms represented in assignments
  const contextMap = new Map();
  for (const item of [...formAssignments, ...subjectAssignments]) {
    if (!item?.academic_term_id) {
      continue;
    }
    const key = `${item.academic_session_id || "0"}:${item.academic_term_id}`;
    if (!contextMap.has(key)) {
      contextMap.set(key, {
        academic_session_id: item.academic_session_id,
        session_name: item.session_name,
        academic_term_id: item.academic_term_id,
        term_name: item.term_name,
      });
    }
  }

  // IMPORTANT SECURITY RULE:
  // Only query GET /api/academic/students when formAssignments.length > 0.
  // Subject-only teachers lack FormTeacherAssignment and receive 403 on /academic/students.
  const formClassStats = [];
  if (formAssignments.length > 0) {
    const uniqueFormPairs = [];
    const seenPairs = new Set();
    for (const fa of formAssignments) {
      const pairKey = `${fa.school_class_id}:${fa.academic_term_id}`;
      if (!seenPairs.has(pairKey)) {
        seenPairs.add(pairKey);
        uniqueFormPairs.push(fa);
      }
      if (uniqueFormPairs.length >= MAX_FORM_CLASS_PROBES) {
        break;
      }
    }

    const studentResults = await runBoundedPool(
      uniqueFormPairs,
      DASHBOARD_CONCURRENCY_LIMIT,
      (fa) =>
        listStudents({
          academicSessionId: fa.academic_session_id,
          academicTermId: fa.academic_term_id,
          schoolClassId: fa.school_class_id,
          isActive: true,
          signal,
        }),
      signal
    );

    if (signal?.aborted) {
      return null;
    }

    uniqueFormPairs.forEach((fa, idx) => {
      const res = studentResults[idx];
      if (res?.status === "fulfilled" && Array.isArray(res.value)) {
        formClassStats.push({
          assignment_id: fa.assignment_id,
          school_class_id: fa.school_class_id,
          class_name: fa.class_name,
          academic_session_id: fa.academic_session_id,
          session_name: fa.session_name,
          academic_term_id: fa.academic_term_id,
          term_name: fa.term_name,
          studentCount: res.value.length,
          studentsPreview: res.value.slice(0, 5),
        });
      } else if (res?.status === "rejected") {
        const norm = normalizeApiError(res.reason);
        if (!norm.isCanceled) {
          warnings.push(
            norm.message ||
              `Could not load student roster for ${fa.class_name}.`
          );
          formClassStats.push({
            assignment_id: fa.assignment_id,
            school_class_id: fa.school_class_id,
            class_name: fa.class_name,
            academic_session_id: fa.academic_session_id,
            session_name: fa.session_name,
            academic_term_id: fa.academic_term_id,
            term_name: fa.term_name,
            studentCount: null,
            studentsPreview: [],
          });
        }
      }
    });
  }

  return {
    teacher: assignmentsData?.teacher || user || null,
    school: user?.school || null,
    formAssignments,
    subjectAssignments,
    academicContexts: Array.from(contextMap.values()),
    formClassStats,
    assignmentsAvailable: true,
    errorMessage: "",
    warnings,
    generatedDateLabel: formatDashboardDateLabel(),
  };
}

/**
 * Progressively loads score-sheet completion and suspension status ONLY for
 * the teacher's active subject teacher assignments. Never queries school-wide runs.
 */
export async function fetchTeacherSubjectActivity({
  subjectAssignments = [],
  permissions = [],
  signal,
}) {
  const safeAssignments = Array.isArray(subjectAssignments)
    ? subjectAssignments
    : [];
  const permSet = new Set(permissions);
  const canReadScoreSheet =
    permSet.has("view_score_sheets") || permSet.has("enter_scores");
  const canCheckSuspension = permSet.has("enter_scores");

  const boundedOfferings = safeAssignments.slice(
    0,
    MAX_TEACHER_SCORE_SHEET_PROBES
  );

  // Deduplicate (school_class_id, academic_term_id) for suspension status checks
  const suspensionPairs = [];
  const seenPairs = new Set();
  for (const item of safeAssignments) {
    if (!item?.school_class_id || !item?.academic_term_id) {
      continue;
    }
    const key = `${item.school_class_id}:${item.academic_term_id}`;
    if (!seenPairs.has(key)) {
      seenPairs.add(key);
      suspensionPairs.push({
        key,
        school_class_id: item.school_class_id,
        academic_term_id: item.academic_term_id,
      });
    }
    if (suspensionPairs.length >= MAX_TEACHER_SUSPENSION_PROBES) {
      break;
    }
  }

  const [sheetSettled, suspensionSettled] = await Promise.all([
    canReadScoreSheet && boundedOfferings.length > 0
      ? runBoundedPool(
          boundedOfferings,
          DASHBOARD_CONCURRENCY_LIMIT,
          (item) =>
            getScoreSheet({
              classSubjectOfferingId: item.class_subject_offering_id,
              signal,
            }),
          signal
        )
      : Promise.resolve([]),
    canCheckSuspension && suspensionPairs.length > 0
      ? runBoundedPool(
          suspensionPairs,
          DASHBOARD_CONCURRENCY_LIMIT,
          (pair) =>
            getScoreEntrySuspensionStatus({
              schoolClassId: pair.school_class_id,
              academicTermId: pair.academic_term_id,
              signal,
            }),
          signal
        )
      : Promise.resolve([]),
  ]);

  if (signal?.aborted) {
    return null;
  }

  const progressByOffering = {};
  boundedOfferings.forEach((item, idx) => {
    const res = sheetSettled[idx];
    if (res?.status === "fulfilled" && res.value) {
      const rows = Array.isArray(res.value.students) ? res.value.students : [];
      const total = rows.length;
      const entered = rows.filter(
        (row) => row?.score !== null && row?.score !== undefined
      ).length;
      progressByOffering[item.class_subject_offering_id] = {
        total,
        entered,
        pending: Math.max(0, total - entered),
        error: "",
      };
    } else if (res?.status === "rejected") {
      const norm = normalizeApiError(res.reason);
      if (!norm.isCanceled) {
        progressByOffering[item.class_subject_offering_id] = {
          total: null,
          entered: null,
          pending: null,
          error: norm.message || "Unavailable",
        };
      }
    }
  });

  const suspensionByClassTerm = {};
  suspensionPairs.forEach((pair, idx) => {
    const res = suspensionSettled[idx];
    if (res?.status === "fulfilled" && res.value) {
      suspensionByClassTerm[pair.key] = {
        is_suspended: Boolean(res.value.is_suspended),
        scope: res.value.scope || null,
        reason: res.value.active_suspension?.reason || "",
        error: "",
      };
    } else if (res?.status === "rejected") {
      const norm = normalizeApiError(res.reason);
      if (!norm.isCanceled) {
        suspensionByClassTerm[pair.key] = {
          is_suspended: null,
          scope: null,
          reason: "",
          error: norm.message || "Unavailable",
        };
      }
    }
  });

  return {
    progressByOffering,
    suspensionByClassTerm,
    truncatedOfferings:
      safeAssignments.length > MAX_TEACHER_SCORE_SHEET_PROBES,
  };
}
