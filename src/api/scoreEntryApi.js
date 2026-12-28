import apiClient from "./apiClient";

export const DEFAULT_ASSESSMENT_WEIGHTS = {
  ca_weight: 40,
  exam_weight: 60,
  total_weight: 100,
  weight_source: "system_default",
  is_using_default_weights: true,
};

export function resolveAssessmentWeights(rawWeights = null) {
  const caRaw = rawWeights?.ca_weight;
  const examRaw = rawWeights?.exam_weight;
  const hasExplicitWeights =
    caRaw !== null &&
    caRaw !== undefined &&
    examRaw !== null &&
    examRaw !== undefined;

  if (!hasExplicitWeights) {
    return { ...DEFAULT_ASSESSMENT_WEIGHTS };
  }

  const ca = Number(caRaw);
  const exam = Number(examRaw);
  const isValidSplit =
    typeof caRaw !== "boolean" &&
    typeof examRaw !== "boolean" &&
    Number.isInteger(ca) &&
    Number.isInteger(exam) &&
    ca >= 1 &&
    ca <= 99 &&
    exam >= 1 &&
    exam <= 99 &&
    ca + exam === 100;

  if (!isValidSplit) {
    return { ...DEFAULT_ASSESSMENT_WEIGHTS };
  }

  const weightSource =
    rawWeights?.weight_source === "school" ||
    rawWeights?.weight_source === "system_default"
      ? rawWeights.weight_source
      : "school";

  const isUsingDefault =
    typeof rawWeights?.is_using_default_weights === "boolean"
      ? rawWeights.is_using_default_weights
      : weightSource === "system_default";

  return {
    ca_weight: ca,
    exam_weight: exam,
    total_weight: 100,
    weight_source: weightSource,
    is_using_default_weights: isUsingDefault,
  };
}

export function buildScoreComponentRules(weightsOrRules = null) {
  if (weightsOrRules?.ca_score && weightsOrRules?.exam_score) {
    return {
      ca_score: weightsOrRules.ca_score,
      exam_score: weightsOrRules.exam_score,
      total_weight: weightsOrRules.total_weight ?? 100,
    };
  }

  const resolved = resolveAssessmentWeights(weightsOrRules);
  return {
    ca_score: {
      key: "ca_score",
      label: "CA",
      min: 0,
      max: resolved.ca_weight,
    },
    exam_score: {
      key: "exam_score",
      label: "Exam",
      min: 0,
      max: resolved.exam_weight,
    },
    total_weight: resolved.total_weight,
  };
}

export function validateScoreComponent(rawValue, ruleKey, weightsOrRules = null) {
  const rules = buildScoreComponentRules(weightsOrRules);
  const rule = rules[ruleKey];
  if (!rule) {
    return { valid: false, value: null, error: "Invalid score component." };
  }

  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed) {
    return {
      valid: false,
      value: null,
      error: `${rule.label} score is required (${rule.min}–${rule.max}).`,
    };
  }

  if (!/^-?\d+$/.test(trimmed)) {
    return {
      valid: false,
      value: null,
      error: `${rule.label} must be a whole number between ${rule.min} and ${rule.max}.`,
    };
  }

  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < rule.min || parsed > rule.max) {
    return {
      valid: false,
      value: null,
      error: `${rule.label} must be between ${rule.min} and ${rule.max}.`,
    };
  }

  return { valid: true, value: parsed, error: "" };
}

export function validateStudentScoreRow(draftRow, weightsOrRules = null) {
  const rules = buildScoreComponentRules(weightsOrRules);
  const caRaw = String(draftRow?.ca_score ?? "").trim();
  const examRaw = String(draftRow?.exam_score ?? "").trim();

  const allBlank = !caRaw && !examRaw;
  if (allBlank) {
    return {
      isComplete: false,
      isEmpty: true,
      isValid: true,
      errors: { ca_score: "", exam_score: "" },
      values: null,
      total: null,
    };
  }

  const caCheck = validateScoreComponent(caRaw, "ca_score", rules);
  const examCheck = validateScoreComponent(examRaw, "exam_score", rules);

  let isValid = caCheck.valid && examCheck.valid;
  let caError = caCheck.error;
  let examError = examCheck.error;
  const totalValue = isValid ? caCheck.value + examCheck.value : null;

  if (isValid && totalValue > rules.total_weight) {
    isValid = false;
    examError = `Combined CA and Exam score cannot exceed ${rules.total_weight}.`;
  }

  return {
    isComplete: true,
    isEmpty: false,
    isValid,
    errors: {
      ca_score: caError,
      exam_score: examError,
    },
    values: isValid
      ? {
          ca_score: caCheck.value,
          exam_score: examCheck.value,
        }
      : null,
    total: isValid ? totalValue : null,
  };
}

// =============================================================================
// Score Sheets & Score Entry Endpoints
// =============================================================================

/**
 * GET /api/student-subject-scores/score-sheet?class_subject_offering_id=...
 */
export async function getScoreSheet({ classSubjectOfferingId, signal }) {
  const response = await apiClient.get("/api/student-subject-scores/score-sheet", {
    params: {
      class_subject_offering_id: Number(classSubjectOfferingId),
    },
    signal,
  });
  const data = response.data || {};
  const weights = resolveAssessmentWeights(data);
  return {
    ...data,
    ca_weight: weights.ca_weight,
    exam_weight: weights.exam_weight,
    total_weight: weights.total_weight,
    weight_source: weights.weight_source,
    is_using_default_weights: weights.is_using_default_weights,
    students: Array.isArray(data.students) ? data.students : [],
  };
}

/**
 * POST /api/student-subject-scores
 */
export async function createStudentSubjectScore(
  { student_id, class_subject_offering_id, ca_score, exam_score },
  { signal } = {}
) {
  const response = await apiClient.post(
    "/api/student-subject-scores",
    {
      student_id: Number(student_id),
      class_subject_offering_id: Number(class_subject_offering_id),
      ca_score: Number(ca_score),
      exam_score: Number(exam_score),
    },
    { signal }
  );
  return response.data;
}

/**
 * POST /api/student-subject-scores/bulk
 * Atomic bulk create-or-update for a single class_subject_offering_id.
 */
export async function bulkSaveStudentSubjectScores(
  { class_subject_offering_id, scores },
  { signal } = {}
) {
  const payload = {
    class_subject_offering_id: Number(class_subject_offering_id),
    scores: Array.isArray(scores)
      ? scores.map((row) => ({
          student_id: Number(row.student_id),
          ca_score: Number(row.ca_score),
          exam_score: Number(row.exam_score),
        }))
      : [],
  };

  const response = await apiClient.post(
    "/api/student-subject-scores/bulk",
    payload,
    { signal }
  );
  return response.data;
}

/**
 * PATCH /api/student-subject-scores/<id>
 */
export async function updateStudentSubjectScore(
  scoreId,
  payload,
  { signal } = {}
) {
  const body = {};
  if (payload?.ca_score !== undefined) {
    body.ca_score = Number(payload.ca_score);
  }
  if (payload?.exam_score !== undefined) {
    body.exam_score = Number(payload.exam_score);
  }

  const response = await apiClient.patch(
    `/api/student-subject-scores/${Number(scoreId)}`,
    body,
    { signal }
  );
  return response.data;
}

// =============================================================================
// Score Audit History Endpoint
// =============================================================================

/**
 * GET /api/student-subject-score-history/<score_id>
 */
export async function getScoreAuditHistory(
  scoreId,
  { schoolId, signal } = {}
) {
  const params = {};
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  const response = await apiClient.get(
    `/api/student-subject-score-history/${Number(scoreId)}`,
    { params, signal }
  );
  return response.data;
}

// =============================================================================
// Score Entry Suspensions / Control Endpoints
// =============================================================================

/**
 * GET /api/academic/score-entry-suspensions/status
 * Checks effective global and optional class-term suspension status.
 */
export async function getScoreEntrySuspensionStatus({
  schoolId,
  schoolClassId,
  academicTermId,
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
    schoolClassId !== null &&
    schoolClassId !== undefined &&
    Number.isInteger(Number(schoolClassId)) &&
    Number(schoolClassId) > 0 &&
    academicTermId !== null &&
    academicTermId !== undefined &&
    Number.isInteger(Number(academicTermId)) &&
    Number(academicTermId) > 0
  ) {
    params.school_class_id = Number(schoolClassId);
    params.academic_term_id = Number(academicTermId);
  }

  const response = await apiClient.get(
    "/api/academic/score-entry-suspensions/status",
    { params, signal }
  );
  return response.data;
}

/**
 * POST /api/academic/score-entry-suspensions/class-term
 */
export async function suspendClassTermScoreEntry(
  { school_class_id, academic_term_id, reason, schoolId },
  { signal } = {}
) {
  const params = {};
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  const body = {
    school_class_id: Number(school_class_id),
    academic_term_id: Number(academic_term_id),
  };
  if (typeof reason === "string" && reason.trim()) {
    body.reason = reason.trim();
  }

  const response = await apiClient.post(
    "/api/academic/score-entry-suspensions/class-term",
    body,
    { params, signal }
  );
  return response.data;
}

/**
 * DELETE /api/academic/score-entry-suspensions/class-term
 */
export async function liftClassTermScoreEntry(
  { school_class_id, academic_term_id, schoolId },
  { signal } = {}
) {
  const params = {
    school_class_id: Number(school_class_id),
    academic_term_id: Number(academic_term_id),
  };
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  const response = await apiClient.delete(
    "/api/academic/score-entry-suspensions/class-term",
    { params, signal }
  );
  return response.data;
}

/**
 * POST /api/academic/score-entry-suspensions/global
 */
export async function suspendGlobalScoreEntry(
  { reason, schoolId } = {},
  { signal } = {}
) {
  const params = {};
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  const body = {};
  if (typeof reason === "string" && reason.trim()) {
    body.reason = reason.trim();
  }

  const response = await apiClient.post(
    "/api/academic/score-entry-suspensions/global",
    body,
    { params, signal }
  );
  return response.data;
}

/**
 * DELETE /api/academic/score-entry-suspensions/global
 */
export async function liftGlobalScoreEntry(
  { schoolId } = {},
  { signal } = {}
) {
  const params = {};
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }

  const response = await apiClient.delete(
    "/api/academic/score-entry-suspensions/global",
    { params, signal }
  );
  return response.data;
}

/**
 * GET /api/academic/score-entry-suspensions
 */
export async function listScoreEntrySuspensions({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  isActive,
  scope,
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
  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  } else if (isActive === "true" || isActive === "false") {
    params.is_active = isActive;
  }
  if (scope === "GLOBAL" || scope === "CLASS_TERM") {
    params.scope = scope;
  }

  const response = await apiClient.get("/api/academic/score-entry-suspensions", {
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

// =============================================================================
// Auth & Tenancy Context Helpers for Score Entry & Control
// =============================================================================

export function resolveScoreEntryAuthContext(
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

  const isSchoolAdmin =
    !isSuperAdmin &&
    (safeRoles.includes("PRINCIPAL") || safeRoles.includes("ICT_ADMIN"));

  const isTeacher = !isSuperAdmin && !isSchoolAdmin && safeRoles.includes("TEACHER");

  const canViewScoreSheets = safePermissions.includes("view_score_sheets");
  const canEnterScores = safePermissions.includes("enter_scores");
  const canViewScoreHistory = safePermissions.includes("view_score_history");
  const canManageSuspensions = safePermissions.includes(
    "manage_score_entry_suspension"
  );

  // Backend audit gap: StudentSubjectScoreService read methods skip SUPER_ADMIN school ownership isolation.
  const isSuperAdminScoreReadRestricted = isSuperAdmin;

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
    isSchoolAdmin,
    isTeacher,
    canViewScoreSheets,
    canEnterScores,
    canViewScoreHistory,
    canManageSuspensions,
    isSuperAdminScoreReadRestricted,
    canAccessScoreSheetsPage:
      !isSuperAdmin && (canViewScoreSheets || canEnterScores),
    canAccessScoreModule:
      canViewScoreSheets ||
      canEnterScores ||
      canViewScoreHistory ||
      canManageSuspensions,
    targetSchool,
    targetSchoolId,
  };
}
