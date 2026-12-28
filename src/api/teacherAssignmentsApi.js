import apiClient from "./apiClient";

// =============================================================================
// Teacher Directory (GET /api/teachers, GET /api/teachers/<id>)
// =============================================================================

export async function listTeachers({ schoolId, isActive, signal } = {}) {
  const params = {};

  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  }

  const response = await apiClient.get("/api/teachers", {
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function getTeacherById(teacherId, { schoolId, signal } = {}) {
  const params = {};
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  const response = await apiClient.get(`/api/teachers/${teacherId}`, {
    params,
    signal,
  });
  return response.data;
}

// =============================================================================
// Authenticated Teacher Self-Discovery
// =============================================================================

export async function getMyTeachingAssignments({ signal } = {}) {
  const response = await apiClient.get("/api/academic/teachers/me/assignments", {
    signal,
  });
  return response.data;
}

// =============================================================================
// Form Teacher Assignments
// =============================================================================

export async function listFormTeachersByTeacher({
  teacherId,
  isActive,
  signal,
} = {}) {
  const params = {
    teacher_id: Number(teacherId),
  };

  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  }

  const response = await apiClient.get("/api/academic/form-teachers", {
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function listFormTeachersForClassTerm({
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
    `/api/academic/classes/${Number(schoolClassId)}/form-teachers/${Number(
      academicTermId
    )}`,
    { params, signal }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function getFormTeacherAssignment(assignmentId, { signal } = {}) {
  const response = await apiClient.get(
    `/api/academic/form-teachers/${Number(assignmentId)}`,
    { signal }
  );
  return response.data;
}

export async function createFormTeacherAssignment(
  { teacher_id, school_class_id, academic_term_id, is_portfolio = false },
  { signal } = {}
) {
  const payload = {
    teacher_id: Number(teacher_id),
    school_class_id: Number(school_class_id),
    academic_term_id: Number(academic_term_id),
    is_portfolio: Boolean(is_portfolio),
  };

  const response = await apiClient.post("/api/academic/form-teachers", payload, {
    signal,
  });
  return response.data;
}

export async function updateFormTeacherAssignment(
  assignmentId,
  { is_portfolio, is_active },
  { signal } = {}
) {
  const payload = {};
  if (typeof is_portfolio === "boolean") {
    payload.is_portfolio = is_portfolio;
  }
  if (typeof is_active === "boolean") {
    payload.is_active = is_active;
  }

  const response = await apiClient.patch(
    `/api/academic/form-teachers/${Number(assignmentId)}`,
    payload,
    { signal }
  );
  return response.data;
}

export async function removeFormTeacherAssignment(assignmentId, { signal } = {}) {
  const response = await apiClient.delete(
    `/api/academic/form-teachers/${Number(assignmentId)}`,
    { signal }
  );
  return response.data;
}

// =============================================================================
// Subject Teacher Assignments (Canonical /api/academic/subject-teacher-assignments)
// =============================================================================

export async function listSubjectTeacherAssignments({
  schoolClassId,
  subjectId,
  academicTermId,
  teacherId,
  isActive,
  signal,
} = {}) {
  const params = {};

  if (Number.isInteger(Number(schoolClassId)) && Number(schoolClassId) > 0) {
    params.school_class_id = Number(schoolClassId);
  }
  if (Number.isInteger(Number(subjectId)) && Number(subjectId) > 0) {
    params.subject_id = Number(subjectId);
  }
  if (Number.isInteger(Number(academicTermId)) && Number(academicTermId) > 0) {
    params.academic_term_id = Number(academicTermId);
  }
  if (Number.isInteger(Number(teacherId)) && Number(teacherId) > 0) {
    params.teacher_id = Number(teacherId);
  }
  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  }

  const response = await apiClient.get(
    "/api/academic/subject-teacher-assignments",
    { params, signal }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function getSubjectTeacherAssignment(assignmentId, { signal } = {}) {
  const response = await apiClient.get(
    `/api/academic/subject-teacher-assignments/${Number(assignmentId)}`,
    { signal }
  );
  return response.data;
}

export async function createSubjectTeacherAssignment(
  { teacher_id, subject_id, school_class_id, academic_term_id },
  { signal } = {}
) {
  const payload = {
    teacher_id: Number(teacher_id),
    subject_id: Number(subject_id),
    school_class_id: Number(school_class_id),
    academic_term_id: Number(academic_term_id),
  };

  const response = await apiClient.post(
    "/api/academic/subject-teacher-assignments",
    payload,
    { signal }
  );
  return response.data;
}

export async function updateSubjectTeacherAssignmentStatus(
  assignmentId,
  isActive,
  { signal } = {}
) {
  const response = await apiClient.patch(
    `/api/academic/subject-teacher-assignments/${Number(assignmentId)}`,
    { is_active: Boolean(isActive) },
    { signal }
  );
  return response.data;
}

export async function reassignSubjectTeacher(
  assignmentId,
  newTeacherId,
  { signal } = {}
) {
  const response = await apiClient.post(
    `/api/academic/subject-teacher-assignments/${Number(assignmentId)}/reassign`,
    { new_teacher_id: Number(newTeacherId) },
    { signal }
  );
  return response.data;
}

export async function removeSubjectTeacherAssignment(
  assignmentId,
  { signal } = {}
) {
  const response = await apiClient.delete(
    `/api/academic/subject-teacher-assignments/${Number(assignmentId)}`,
    { signal }
  );
  return response.data;
}

// =============================================================================
// Auth & Tenancy Helpers for Teacher Assignments
// =============================================================================

export function resolveTeacherAssignmentAuthContext(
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

  const isTeacher = safeRoles.includes("TEACHER");
  const canAssignFormTeachers = safePermissions.includes("assign_form_teachers");
  const canAssignSubjectTeachers = safePermissions.includes(
    "assign_subject_teachers"
  );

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
    isTeacher,
    canAssignFormTeachers,
    canAssignSubjectTeachers,
    canAccessTeacherAssignments:
      canAssignFormTeachers || canAssignSubjectTeachers,
    targetSchool,
    targetSchoolId,
  };
}
