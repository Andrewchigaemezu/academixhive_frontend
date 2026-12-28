import apiClient from "./apiClient";

export const ALLOWED_CLASS_LEVELS = [
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
  "Primary 6",
  "JS 1",
  "JS 2",
  "JS 3",
  "SS 1",
  "SS 2",
  "SS 3",
];

// =============================================================================
// Academic Sessions
// =============================================================================

export async function getAcademicSessions({ schoolId, signal } = {}) {
  const params = {};
  if (schoolId) {
    params.school_id = schoolId;
  }
  const response = await apiClient.get("/api/academic/sessions", {
    params,
    signal,
  });
  return response.data;
}

export async function getAcademicSessionById(sessionId, { signal } = {}) {
  const response = await apiClient.get(`/api/academic/sessions/${sessionId}`, {
    signal,
  });
  return response.data;
}

export async function createAcademicSession(
  { schoolId, name, start_date, end_date },
  { signal } = {}
) {
  const body = { name, start_date, end_date };
  if (schoolId) {
    body.school_id = schoolId;
  }
  const response = await apiClient.post("/api/academic/sessions", body, {
    signal,
  });
  return response.data;
}

export async function updateAcademicSession(
  sessionId,
  payload,
  { signal } = {}
) {
  const response = await apiClient.patch(
    `/api/academic/sessions/${sessionId}`,
    payload,
    { signal }
  );
  return response.data;
}

export async function activateAcademicSession(sessionId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/academic/sessions/${sessionId}/activate`,
    undefined,
    { signal }
  );
  return response.data;
}

export async function deactivateAcademicSession(sessionId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/academic/sessions/${sessionId}/deactivate`,
    undefined,
    { signal }
  );
  return response.data;
}

export async function deleteAcademicSession(sessionId, { signal } = {}) {
  await apiClient.delete(`/api/academic/sessions/${sessionId}`, { signal });
  return true;
}

// =============================================================================
// Academic Terms
// =============================================================================

export async function getAcademicTerms(sessionId, { signal } = {}) {
  const response = await apiClient.get(
    `/api/academic/sessions/${sessionId}/terms`,
    { signal }
  );
  return response.data;
}

export async function getAcademicTermById(termId, { signal } = {}) {
  const response = await apiClient.get(`/api/academic/terms/${termId}`, {
    signal,
  });
  return response.data;
}

export async function createAcademicTerm(
  sessionId,
  { name, term_number, start_date, end_date },
  { signal } = {}
) {
  const response = await apiClient.post(
    `/api/academic/sessions/${sessionId}/terms`,
    {
      name,
      term_number: Number(term_number),
      start_date,
      end_date,
    },
    { signal }
  );
  return response.data;
}

export async function updateAcademicTerm(termId, payload, { signal } = {}) {
  const response = await apiClient.patch(
    `/api/academic/terms/${termId}`,
    payload,
    { signal }
  );
  return response.data;
}

export async function activateAcademicTerm(termId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/academic/terms/${termId}/activate`,
    undefined,
    { signal }
  );
  return response.data;
}

export async function deactivateAcademicTerm(termId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/academic/terms/${termId}/deactivate`,
    undefined,
    { signal }
  );
  return response.data;
}

export async function deleteAcademicTerm(termId, { signal } = {}) {
  await apiClient.delete(`/api/academic/terms/${termId}`, { signal });
  return true;
}

// =============================================================================
// School Classes & Arms (session-scoped level + arm)
// =============================================================================

export async function getAcademicClasses({
  academicSessionId,
  schoolId,
  signal,
} = {}) {
  const params = {
    academic_session_id: academicSessionId,
  };
  if (schoolId) {
    params.school_id = schoolId;
  }
  const response = await apiClient.get("/api/academic/classes", {
    params,
    signal,
  });
  return response.data;
}

export async function getAcademicClassById(schoolClassId, { signal } = {}) {
  const response = await apiClient.get(
    `/api/academic/classes/${schoolClassId}`,
    { signal }
  );
  return response.data;
}

export async function createAcademicClass(
  { academic_session_id, level, arm, school_id },
  { signal } = {}
) {
  const body = {
    academic_session_id: Number(academic_session_id),
    level,
    arm,
  };
  if (school_id) {
    body.school_id = school_id;
  }
  const response = await apiClient.post("/api/academic/classes", body, {
    signal,
  });
  return response.data;
}

export async function updateAcademicClass(
  schoolClassId,
  payload,
  { signal } = {}
) {
  const response = await apiClient.patch(
    `/api/academic/classes/${schoolClassId}`,
    payload,
    { signal }
  );
  return response.data;
}

export async function deleteAcademicClass(schoolClassId, { signal } = {}) {
  await apiClient.delete(`/api/academic/classes/${schoolClassId}`, {
    signal,
  });
  return true;
}

// =============================================================================
// Subjects
// =============================================================================

export async function getSubjects({ schoolId, signal } = {}) {
  const params = {};
  if (schoolId) {
    params.school_id = schoolId;
  }
  const response = await apiClient.get("/api/academic/subjects", {
    params,
    signal,
  });
  return response.data;
}

export async function getSubjectById(subjectId, { signal } = {}) {
  const response = await apiClient.get(`/api/academic/subjects/${subjectId}`, {
    signal,
  });
  return response.data;
}

export async function createSubject(
  { name, code, school_id },
  { signal } = {}
) {
  const body = { name };
  if (typeof code === "string" && code.trim()) {
    body.code = code.trim();
  }
  if (school_id) {
    body.school_id = school_id;
  }
  const response = await apiClient.post("/api/academic/subjects", body, {
    signal,
  });
  return response.data;
}

export async function updateSubject(subjectId, payload, { signal } = {}) {
  const response = await apiClient.patch(
    `/api/academic/subjects/${subjectId}`,
    payload,
    { signal }
  );
  return response.data;
}

export async function deleteSubject(subjectId, { signal } = {}) {
  await apiClient.delete(`/api/academic/subjects/${subjectId}`, { signal });
  return true;
}

// =============================================================================
// Class Subject Offerings
// =============================================================================

export async function getClassSubjectOfferings({
  schoolClassId,
  academicTermId,
  isActive,
  signal,
} = {}) {
  const params = {};
  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  }
  const response = await apiClient.get(
    `/api/academic/classes/${schoolClassId}/subjects/${academicTermId}`,
    { params, signal }
  );
  return response.data;
}

export async function createClassSubjectOffering(
  { school_class_id, subject_id, academic_term_id, display_order },
  { signal } = {}
) {
  const response = await apiClient.post(
    "/api/academic/class-subject-offerings",
    {
      school_class_id: Number(school_class_id),
      subject_id: Number(subject_id),
      academic_term_id: Number(academic_term_id),
      display_order: Number(display_order),
    },
    { signal }
  );
  return response.data;
}

export async function syncClassSubjectOfferings(
  { school_class_id, academic_term_id, subjects },
  { signal } = {}
) {
  const response = await apiClient.post(
    "/api/academic/class-subject-offerings/sync",
    {
      school_class_id: Number(school_class_id),
      academic_term_id: Number(academic_term_id),
      subjects: Array.isArray(subjects) ? subjects.map(Number) : [],
    },
    { signal }
  );
  return response.data;
}

export async function updateClassSubjectOffering(
  offeringId,
  payload,
  { signal } = {}
) {
  const response = await apiClient.patch(
    `/api/academic/class-subject-offerings/${offeringId}`,
    payload,
    { signal }
  );
  return response.data;
}

export async function removeClassSubjectOffering(offeringId, { signal } = {}) {
  const response = await apiClient.delete(
    `/api/academic/class-subject-offerings/${offeringId}`,
    { signal }
  );
  return response.data;
}

// =============================================================================
// Academic Auth & Tenancy Helpers
// =============================================================================

export function resolveAcademicAuthContext(
  user,
  roles = [],
  permissions = [],
  activeSchool = null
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

  const canManageSessions = safePermissions.includes("manage_academic_sessions");
  const canManageClasses = safePermissions.includes("manage_classes");
  const canManageSubjects = safePermissions.includes("manage_subjects");

  const targetSchool = isSuperAdmin
    ? activeSchool
    : user?.school ||
      (user?.school_id
        ? { id: user.school_id, name: `School #${user.school_id}` }
        : null);

  const targetSchoolId = targetSchool?.id ?? null;

  return {
    roles: safeRoles,
    permissions: safePermissions,
    isSuperAdmin,
    canManageSessions,
    canManageClasses,
    canManageSubjects,
    canAccessAcademicSetup:
      canManageSessions || canManageClasses || canManageSubjects,
    targetSchool,
    targetSchoolId,
  };
}
