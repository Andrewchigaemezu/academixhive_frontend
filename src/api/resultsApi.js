import apiClient from "./apiClient";

export const RESULT_RUN_STATUSES = {
  COMPUTED: "COMPUTED",
  PUBLISHED: "PUBLISHED",
  UNLOCKED: "UNLOCKED",
  SUPERSEDED: "SUPERSEDED",
};

export const RESULT_RUN_STATUS_META = {
  [RESULT_RUN_STATUSES.COMPUTED]: {
    label: "Computed",
    description: "Results are computed and raw scores are locked pending publication.",
  },
  [RESULT_RUN_STATUSES.PUBLISHED]: {
    label: "Published",
    description: "Results are published and accessible for approved checking.",
  },
  [RESULT_RUN_STATUSES.UNLOCKED]: {
    label: "Unlocked",
    description: "Score entry is unlocked for adjustments; recomputation is required before publishing.",
  },
  [RESULT_RUN_STATUSES.SUPERSEDED]: {
    label: "Superseded",
    description: "Historical run replaced by a newer computation version.",
  },
};

export const RESULTS_TAB_IDS = ["compute", "runs", "publish", "access-block"];

export const SCRATCH_CARD_COVERAGE_INCOMPLETE_CODE =
  "SCRATCH_CARD_COVERAGE_INCOMPLETE";

export function isScratchCardCoverageError(error) {
  return Boolean(
    error &&
      error.status === 403 &&
      error.code === SCRATCH_CARD_COVERAGE_INCOMPLETE_CODE
  );
}

function parsePositiveInt(value, fieldName) {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (typeof value === "string" && !value.trim())
  ) {
    throw new Error(`${fieldName} must be a positive integer.`);
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`${fieldName} must be a positive integer.`);
  }
  return num;
}

function buildOptionalPositiveInt(value) {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (typeof value === "string" && !value.trim())
  ) {
    return undefined;
  }
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : undefined;
}

// =============================================================================
// Auth & Tenancy Context Helper
// =============================================================================

export function resolveResultsAuthContext(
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

  const isAdminUser =
    isSuperAdmin ||
    safeRoles.includes("PRINCIPAL") ||
    safeRoles.includes("ICT_ADMIN");

  const hasManageResultComputation = safePermissions.includes(
    "manage_result_computation"
  );
  const hasViewResults = safePermissions.includes("view_results");
  const hasPublishResults = safePermissions.includes("publish_results");
  const hasUnpublishResults = safePermissions.includes("unpublish_results");
  const hasBlockResultAccess = safePermissions.includes("block_result_access");

  const canComputeResults = isAdminUser && hasManageResultComputation;
  const canViewRuns = isAdminUser && hasViewResults;
  const canPublish = isAdminUser && hasPublishResults;
  const canUnpublish = isAdminUser && hasUnpublishResults;
  const canUnlock = isAdminUser && hasManageResultComputation;
  const canManagePublishUnlock = canPublish || canUnpublish || canUnlock;
  const canBlockResultAccess =
    isAdminUser && hasViewResults && hasBlockResultAccess;

  const canAccessResults =
    canComputeResults ||
    canViewRuns ||
    canManagePublishUnlock ||
    canBlockResultAccess;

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
    isAdminUser,
    isTeacherOnly: !isAdminUser && safeRoles.includes("TEACHER"),
    canComputeResults,
    canViewRuns,
    canPublish,
    canUnpublish,
    canUnlock,
    canManagePublishUnlock,
    canBlockResultAccess,
    canAccessResults,
    targetSchool,
    targetSchoolId,
  };
}

// =============================================================================
// Results & Computation Endpoints
// =============================================================================

/**
 * POST /api/results/compute
 * Requires school_id, academic_session_id, academic_term_id, and school_class_id
 * in the JSON body for all callers (including SUPER_ADMIN).
 */
export async function computeResults(
  { school_id, academic_session_id, academic_term_id, school_class_id },
  { signal } = {}
) {
  const payload = {
    school_id: parsePositiveInt(school_id, "school_id"),
    academic_session_id: parsePositiveInt(
      academic_session_id,
      "academic_session_id"
    ),
    academic_term_id: parsePositiveInt(academic_term_id, "academic_term_id"),
    school_class_id: parsePositiveInt(school_class_id, "school_class_id"),
  };

  const response = await apiClient.post("/api/results/compute", payload, {
    signal,
  });
  return response.data;
}

/**
 * GET /api/results/runs
 */
export async function listComputationRuns({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  status,
  isActive,
  signal,
} = {}) {
  const params = {};

  const parsedSchoolId = buildOptionalPositiveInt(schoolId);
  if (parsedSchoolId !== undefined) {
    params.school_id = parsedSchoolId;
  }

  const parsedSessionId = buildOptionalPositiveInt(academicSessionId);
  if (parsedSessionId !== undefined) {
    params.academic_session_id = parsedSessionId;
  }

  const parsedTermId = buildOptionalPositiveInt(academicTermId);
  if (parsedTermId !== undefined) {
    params.academic_term_id = parsedTermId;
  }

  const parsedClassId = buildOptionalPositiveInt(schoolClassId);
  if (parsedClassId !== undefined) {
    params.school_class_id = parsedClassId;
  }

  if (typeof status === "string" && status.trim()) {
    const normalizedStatus = status.trim().toUpperCase();
    if (Object.values(RESULT_RUN_STATUSES).includes(normalizedStatus)) {
      params.status = normalizedStatus;
    }
  }

  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  } else if (isActive === "true" || isActive === "false") {
    params.is_active = isActive;
  }

  const response = await apiClient.get("/api/results/runs", {
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * GET /api/results/runs/<run_id>
 */
export async function getComputationRun(runId, { signal } = {}) {
  const id = parsePositiveInt(runId, "runId");
  const response = await apiClient.get(`/api/results/runs/${id}`, { signal });
  return response.data;
}

/**
 * GET /api/results/runs/<run_id>/students
 */
export async function getComputationRunResults(runId, { signal } = {}) {
  const id = parsePositiveInt(runId, "runId");
  const response = await apiClient.get(`/api/results/runs/${id}/students`, {
    signal,
  });
  const data = response.data || {};
  return {
    run: data.run ?? null,
    results: Array.isArray(data.results) ? data.results : [],
  };
}

/**
 * GET /api/results/runs/<run_id>/access-block-students
 * Restricted student identity & block-status listing for ResultAccessBlockingTab.
 */
export async function getAccessBlockRunStudents(runId, { signal } = {}) {
  const id = parsePositiveInt(runId, "runId");
  const response = await apiClient.get(
    `/api/results/runs/${id}/access-block-students`,
    { signal }
  );
  const data = response.data || {};
  return {
    students: Array.isArray(data.students) ? data.students : [],
  };
}

/**
 * POST /api/results/runs/<run_id>/publish
 */
export async function publishComputationRun(runId, { signal } = {}) {
  const id = parsePositiveInt(runId, "runId");
  const response = await apiClient.post(
    `/api/results/runs/${id}/publish`,
    undefined,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/results/runs/<run_id>/unpublish
 */
export async function unpublishComputationRun(runId, { signal } = {}) {
  const id = parsePositiveInt(runId, "runId");
  const response = await apiClient.post(
    `/api/results/runs/${id}/unpublish`,
    undefined,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/results/runs/<run_id>/unlock
 * Sends unlock_reason only when a non-empty string is supplied.
 */
export async function unlockComputationRun(
  runId,
  { unlock_reason, signal } = {}
) {
  const id = parsePositiveInt(runId, "runId");
  const hasReason =
    typeof unlock_reason === "string" && unlock_reason.trim().length > 0;
  const payload = hasReason
    ? { unlock_reason: unlock_reason.trim() }
    : undefined;

  const response = await apiClient.post(
    `/api/results/runs/${id}/unlock`,
    payload,
    { signal }
  );
  return response.data;
}

/**
 * PATCH /api/results/term-results/<term_result_id>/access-block
 * Sends a strict boolean for is_access_blocked.
 */
export async function setTermResultAccessBlock(
  termResultId,
  isAccessBlocked,
  { signal } = {}
) {
  const id = parsePositiveInt(termResultId, "termResultId");
  if (typeof isAccessBlocked !== "boolean") {
    throw new Error("isAccessBlocked must be a boolean.");
  }

  const response = await apiClient.patch(
    `/api/results/term-results/${id}/access-block`,
    { is_access_blocked: isAccessBlocked },
    { signal }
  );
  return response.data;
}
