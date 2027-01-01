import apiClient from "./apiClient";

export const MAX_BULK_STUDENTS = 100;

export const STUDENT_GENDER_OPTIONS = ["Male", "Female"];

// =============================================================================
// Student API Endpoints
// =============================================================================

/**
 * GET /api/academic/students
 * Lists students belonging to the selected school.
 * Supported query parameters ONLY:
 * - school_id (SUPER_ADMIN only)
 * - academic_session_id
 * - academic_term_id
 * - school_class_id
 * - is_active ('true' | 'false' | 'all')
 */
export async function listStudents({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  isActive,
  signal,
} = {}) {
  const params = {};

  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }
  if (
    academicSessionId !== null &&
    academicSessionId !== undefined &&
    Number.isInteger(Number(academicSessionId)) &&
    Number(academicSessionId) > 0
  ) {
    params.academic_session_id = Number(academicSessionId);
  }
  if (
    academicTermId !== null &&
    academicTermId !== undefined &&
    Number.isInteger(Number(academicTermId)) &&
    Number(academicTermId) > 0
  ) {
    params.academic_term_id = Number(academicTermId);
  }
  if (
    schoolClassId !== null &&
    schoolClassId !== undefined &&
    Number.isInteger(Number(schoolClassId)) &&
    Number(schoolClassId) > 0
  ) {
    params.school_class_id = Number(schoolClassId);
  }

  if (isActive === true || isActive === "true") {
    params.is_active = "true";
  } else if (isActive === false || isActive === "false") {
    params.is_active = "false";
  } else if (isActive === "all") {
    params.is_active = "all";
  }

  const response = await apiClient.get("/api/academic/students", {
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * GET /api/academic/students/<student_id>
 */
export async function getStudent(studentId, { signal } = {}) {
  const response = await apiClient.get(
    `/api/academic/students/${Number(studentId)}`,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/academic/students
 * Atomically creates Student, StudentEnrollment, and initial StudentTermPlacement.
 */
export async function registerStudent(
  {
    school_id,
    registration_number,
    surname,
    first_name,
    other_name,
    gender,
    date_of_birth,
    academic_session_id,
    academic_term_id,
    school_class_id,
  },
  { signal } = {}
) {
  const payload = {
    registration_number: String(registration_number || "").trim(),
    surname: String(surname || "").trim(),
    first_name: String(first_name || "").trim(),
    gender: String(gender || "").trim(),
    date_of_birth: String(date_of_birth || "").trim(),
    academic_session_id: Number(academic_session_id),
    academic_term_id: Number(academic_term_id),
    school_class_id: Number(school_class_id),
  };

  if (typeof other_name === "string" && other_name.trim()) {
    payload.other_name = other_name.trim();
  }

  if (
    school_id !== null &&
    school_id !== undefined &&
    Number.isInteger(Number(school_id)) &&
    Number(school_id) > 0
  ) {
    payload.school_id = Number(school_id);
  }

  const response = await apiClient.post("/api/academic/students", payload, {
    signal,
  });
  return response.data;
}

/**
 * PATCH /api/academic/students/<student_id>
 * Supported fields: surname, first_name, other_name, gender, date_of_birth, passport_photo_key
 */
export async function updateStudent(
  studentId,
  { surname, first_name, other_name, gender, date_of_birth },
  { signal } = {}
) {
  const payload = {};

  if (surname !== undefined) {
    payload.surname = String(surname).trim();
  }
  if (first_name !== undefined) {
    payload.first_name = String(first_name).trim();
  }
  if (other_name !== undefined) {
    const cleanOther =
      typeof other_name === "string" ? other_name.trim() : other_name;
    payload.other_name = cleanOther || null;
  }
  if (gender !== undefined) {
    payload.gender = String(gender).trim();
  }
  if (date_of_birth !== undefined) {
    payload.date_of_birth = String(date_of_birth).trim();
  }

  const response = await apiClient.patch(
    `/api/academic/students/${Number(studentId)}`,
    payload,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/academic/students/<student_id>/deactivate
 */
export async function deactivateStudent(studentId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/academic/students/${Number(studentId)}/deactivate`,
    {},
    { signal }
  );
  return response.data;
}

/**
 * POST /api/academic/students/<student_id>/reactivate
 */
export async function reactivateStudent(studentId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/academic/students/${Number(studentId)}/reactivate`,
    {},
    { signal }
  );
  return response.data;
}

/**
 * POST /api/academic/students/bulk-deactivate
 */
export async function bulkDeactivateStudents(
  { student_ids, school_id },
  { signal } = {}
) {
  const payload = {
    student_ids: Array.isArray(student_ids) ? student_ids.map(Number) : [],
  };

  if (
    school_id !== null &&
    school_id !== undefined &&
    Number.isInteger(Number(school_id)) &&
    Number(school_id) > 0
  ) {
    payload.school_id = Number(school_id);
  }

  const response = await apiClient.post(
    "/api/academic/students/bulk-deactivate",
    payload,
    { signal }
  );
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * POST /api/academic/students/bulk-reactivate
 */
export async function bulkReactivateStudents(
  { student_ids, school_id },
  { signal } = {}
) {
  const payload = {
    student_ids: Array.isArray(student_ids) ? student_ids.map(Number) : [],
  };

  if (
    school_id !== null &&
    school_id !== undefined &&
    Number.isInteger(Number(school_id)) &&
    Number(school_id) > 0
  ) {
    payload.school_id = Number(school_id);
  }

  const response = await apiClient.post(
    "/api/academic/students/bulk-reactivate",
    payload,
    { signal }
  );
  return Array.isArray(response.data) ? response.data : [];
}

// =============================================================================
// Student Placements / Bulk Transfers & Promotions
// =============================================================================

/**
 * POST /api/academic/student-placements/bulk-transfer
 */
export async function bulkTransferStudents(
  { source, destination, student_ids, confirm_score_deletion },
  { signal } = {}
) {
  const payload = {
    source: {
      academic_session_id: Number(source?.academic_session_id),
      academic_term_id: Number(source?.academic_term_id),
      school_class_id: Number(source?.school_class_id),
    },
    destination: {
      academic_session_id: Number(destination?.academic_session_id),
      academic_term_id: Number(destination?.academic_term_id),
      school_class_id: Number(destination?.school_class_id),
    },
    student_ids: Array.isArray(student_ids) ? student_ids.map(Number) : [],
  };

  if (confirm_score_deletion === true) {
    payload.confirm_score_deletion = true;
  }

  const response = await apiClient.post(
    "/api/academic/student-placements/bulk-transfer",
    payload,
    { signal }
  );
  return response.data;
}

export function isScoreDeletionConfirmationError(message = "") {
  const lower = String(message || "").toLowerCase();
  return (
    lower.includes("confirm_score_deletion") ||
    lower.includes("existing current-term raw scores will be deleted")
  );
}

export function isResultComputationLockError(message = "") {
  const lower = String(message || "").toLowerCase();
  return lower.includes("active result computation run");
}

// =============================================================================
// Student Auth, Permissions & Formatting Helpers
// =============================================================================

export function formatStudentFullName(student) {
  if (!student) {
    return "";
  }
  return [student.surname, student.first_name, student.other_name]
    .filter((part) => typeof part === "string" && part.trim())
    .join(" ");
}

export function getEligibleFormAssignments(formAssignments = []) {
  if (!Array.isArray(formAssignments)) {
    return [];
  }
  return formAssignments.filter((item) => {
    if (!item || item.is_active === false) {
      return false;
    }
    const sessionId = Number(item.academic_session_id);
    const termId = Number(item.academic_term_id);
    const classId = Number(item.school_class_id);
    return (
      Number.isInteger(sessionId) &&
      sessionId > 0 &&
      Number.isInteger(termId) &&
      termId > 0 &&
      Number.isInteger(classId) &&
      classId > 0
    );
  });
}

export function findEligibleFormAssignmentById(
  formAssignments = [],
  assignmentId
) {
  if (
    assignmentId === null ||
    assignmentId === undefined ||
    typeof assignmentId === "boolean"
  ) {
    return null;
  }
  const clean = String(assignmentId).trim();
  if (!/^\d+$/.test(clean)) {
    return null;
  }
  const targetId = Number(clean);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return null;
  }
  return (
    getEligibleFormAssignments(formAssignments).find(
      (item) => Number(item.assignment_id) === targetId
    ) || null
  );
}

export function buildFormTeacherAcademicOptions(
  eligibleAssignments = [],
  { sessionId = "", termId = "" } = {}
) {
  const safeAssignments = getEligibleFormAssignments(eligibleAssignments);
  const selectedSessionKey = String(sessionId || "");
  const selectedTermKey = String(termId || "");

  const sessionMap = new Map();
  const termMap = new Map();
  const classMap = new Map();

  for (const item of safeAssignments) {
    const itemSessionId = String(item.academic_session_id);
    const itemTermId = String(item.academic_term_id);
    const itemClassId = String(item.school_class_id);

    if (!sessionMap.has(itemSessionId)) {
      sessionMap.set(itemSessionId, {
        id: Number(item.academic_session_id),
        name: item.session_name || `Session #${item.academic_session_id}`,
        is_active: false,
      });
    }

    if (selectedSessionKey && itemSessionId === selectedSessionKey) {
      if (!termMap.has(itemTermId)) {
        termMap.set(itemTermId, {
          id: Number(item.academic_term_id),
          academic_session_id: Number(item.academic_session_id),
          name: item.term_name || `Term #${item.academic_term_id}`,
          term_number: item.term_number ?? null,
          is_active: false,
        });
      }

      if (selectedTermKey && itemTermId === selectedTermKey) {
        if (!classMap.has(itemClassId)) {
          classMap.set(itemClassId, {
            id: Number(item.school_class_id),
            academic_session_id: Number(item.academic_session_id),
            name:
              item.class_name ||
              `${item.class_level || ""} ${item.arm || ""}`.trim() ||
              `Class #${item.school_class_id}`,
            level: item.class_level || "",
            arm: item.arm || "",
          });
        }
      }
    }
  }

  return {
    sessions: Array.from(sessionMap.values()),
    terms: Array.from(termMap.values()),
    classes: Array.from(classMap.values()),
  };
}

export function isEligibleFormAssignmentSelection(
  eligibleAssignments = [],
  { academicSessionId, academicTermId, schoolClassId } = {}
) {
  const safeAssignments = getEligibleFormAssignments(eligibleAssignments);
  const sId = Number(academicSessionId);
  const tId = Number(academicTermId);
  const cId = Number(schoolClassId);

  if (
    !Number.isInteger(sId) ||
    sId <= 0 ||
    !Number.isInteger(tId) ||
    tId <= 0 ||
    !Number.isInteger(cId) ||
    cId <= 0
  ) {
    return null;
  }

  return (
    safeAssignments.find(
      (item) =>
        Number(item.academic_session_id) === sId &&
        Number(item.academic_term_id) === tId &&
        Number(item.school_class_id) === cId
    ) || null
  );
}

export function resolveFormTeacherInitialPlacement(
  eligibleAssignments = [],
  requestedContext = null
) {
  const safeAssignments = getEligibleFormAssignments(eligibleAssignments);
  if (safeAssignments.length === 0) {
    return {
      sessionId: "",
      termId: "",
      classId: "",
      singleAssignment: null,
    };
  }

  if (safeAssignments.length === 1) {
    const only = safeAssignments[0];
    return {
      sessionId: String(only.academic_session_id),
      termId: String(only.academic_term_id),
      classId: String(only.school_class_id),
      singleAssignment: only,
    };
  }

  const reqSession = String(requestedContext?.sessionId || "").trim();
  const reqTerm = String(requestedContext?.termId || "").trim();
  const reqClass = String(requestedContext?.classId || "").trim();

  if (reqSession && reqTerm && reqClass) {
    const exactMatch = isEligibleFormAssignmentSelection(safeAssignments, {
      academicSessionId: reqSession,
      academicTermId: reqTerm,
      schoolClassId: reqClass,
    });
    if (exactMatch) {
      return {
        sessionId: String(exactMatch.academic_session_id),
        termId: String(exactMatch.academic_term_id),
        classId: String(exactMatch.school_class_id),
        singleAssignment: null,
      };
    }
  }

  const options = buildFormTeacherAcademicOptions(safeAssignments);
  if (reqSession && options.sessions.some((s) => String(s.id) === reqSession)) {
    const termOpts = buildFormTeacherAcademicOptions(safeAssignments, {
      sessionId: reqSession,
    }).terms;
    const validTerm =
      reqTerm && termOpts.some((t) => String(t.id) === reqTerm) ? reqTerm : "";
    return {
      sessionId: reqSession,
      termId: validTerm,
      classId: "",
      singleAssignment: null,
    };
  }

  if (options.sessions.length === 1) {
    return {
      sessionId: String(options.sessions[0].id),
      termId: "",
      classId: "",
      singleAssignment: null,
    };
  }

  return {
    sessionId: "",
    termId: "",
    classId: "",
    singleAssignment: null,
  };
}

export function resolveStudentAuthContext(
  user,
  roles = [],
  permissions = [],
  activeSchool = null,
  teacherFormAssignments = null
) {
  const safeRoles =
    Array.isArray(roles) && roles.length > 0
      ? roles
      : Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : user?.role
          ? [user.role]
          : [];

  const safePermissions =
    Array.isArray(permissions) && permissions.length > 0
      ? permissions
      : Array.isArray(user?.permissions)
        ? user.permissions
        : [];

  const isSuperAdmin =
    safeRoles.includes("SUPER_ADMIN") &&
    (user?.school_id === null || user?.school_id === undefined);

  const isAdmin =
    isSuperAdmin ||
    safeRoles.includes("PRINCIPAL") ||
    safeRoles.includes("ICT_ADMIN");

  const isTeacherOnly = !isAdmin && safeRoles.includes("TEACHER");
  const eligibleFormAssignments = getEligibleFormAssignments(
    teacherFormAssignments
  );
  const hasActiveFormAssignments = eligibleFormAssignments.length > 0;

  const canViewStudents = isTeacherOnly
    ? hasActiveFormAssignments && safePermissions.includes("view_students")
    : safePermissions.includes("view_students");

  const canCreateStudents = isTeacherOnly
    ? hasActiveFormAssignments
    : safePermissions.includes("create_students");

  const canEditStudents = isTeacherOnly
    ? hasActiveFormAssignments
    : safePermissions.includes("edit_students");

  const canManageStudentStatus =
    isAdmin && safePermissions.includes("edit_students");
  const canViewInactiveStudents =
    isAdmin && safePermissions.includes("view_students");
  const canMoveStudents =
    isAdmin && safePermissions.includes("move_students");

  const targetSchool = isSuperAdmin
    ? activeSchool
    : user?.school ||
      (user?.school_id
        ? { id: user.school_id, name: "My School" }
        : null);

  const targetSchoolId = targetSchool?.id ?? null;

  return {
    userId: user?.id ?? null,
    roles: safeRoles,
    permissions: safePermissions,
    isSuperAdmin,
    isAdmin,
    isTeacherOnly,
    hasActiveFormAssignments,
    canViewStudents,
    canCreateStudents,
    canEditStudents,
    canManageStudentStatus,
    canViewInactiveStudents,
    canMoveStudents,
    canAccessStudentModule:
      canViewStudents || canCreateStudents || canEditStudents || canMoveStudents,
    targetSchool,
    targetSchoolId,
  };
}

export function resolveStudentPlacementLabels({
  sessions = [],
  terms = [],
  classes = [],
  academicSessionId,
  academicTermId,
  schoolClassId,
}) {
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeTerms = Array.isArray(terms) ? terms : [];
  const safeClasses = Array.isArray(classes) ? classes : [];

  const matchedSession = safeSessions.find(
    (s) => String(s?.id) === String(academicSessionId)
  );
  const matchedTerm = safeTerms.find(
    (t) => String(t?.id) === String(academicTermId)
  );
  const matchedClass = safeClasses.find(
    (c) => String(c?.id) === String(schoolClassId)
  );

  return {
    sessionLabel: matchedSession
      ? matchedSession.name
      : `Session #${academicSessionId}`,
    termLabel: matchedTerm
      ? matchedTerm.term_number !== undefined &&
        matchedTerm.term_number !== null
        ? `Term ${matchedTerm.term_number} — ${matchedTerm.name}`
        : matchedTerm.name
      : `Term #${academicTermId}`,
    classLabel: matchedClass
      ? matchedClass.name ||
        `${matchedClass.level || ""} ${matchedClass.arm || ""}`.trim()
      : `Class #${schoolClassId}`,
  };
}

export function getVisibleRegistrationConfirmation({
  confirmationState,
  loadedSchoolId = null,
  targetSchoolId = null,
}) {
  if (!confirmationState || !confirmationState.student) {
    return null;
  }
  const expectedLoadedId = loadedSchoolId ?? null;
  const expectedTargetId = targetSchoolId ?? null;
  if (
    confirmationState.schoolId !== expectedLoadedId ||
    confirmationState.schoolId !== expectedTargetId
  ) {
    return null;
  }
  return confirmationState;
}
