import apiClient from "./apiClient";

export const DEFAULT_ASSESSMENT_WEIGHTS = {
  ca_weight: 40,
  exam_weight: 60,
  total_weight: 100,
  weight_source: "system_default",
  is_using_default_weights: true,
};

export const REFERENCE_GRADING_BANDS = [
  { grade: "A", min_score: 70, max_score: 100, remark: "Excellent", display_order: 1 },
  { grade: "B", min_score: 60, max_score: 69, remark: "Very Good", display_order: 2 },
  { grade: "C", min_score: 50, max_score: 59, remark: "Good", display_order: 3 },
  { grade: "D", min_score: 45, max_score: 49, remark: "Fair", display_order: 4 },
  { grade: "E", min_score: 40, max_score: 44, remark: "Pass", display_order: 5 },
  { grade: "F", min_score: 0, max_score: 39, remark: "Fail", display_order: 6 },
];

export const PSYCHOMOTOR_RATING_SCALE = [
  { rating: 1, label: "Needs Improvement" },
  { rating: 2, label: "Fair" },
  { rating: 3, label: "Good" },
  { rating: 4, label: "Excellent" },
];

export const REFERENCE_PSYCHOMOTOR_SKILLS = [
  "Punctuality",
  "Neatness",
  "Honesty",
  "Leadership",
  "Cooperation",
  "Self-control",
];

function buildSchoolParams(schoolId) {
  const params = {};
  if (
    schoolId !== null &&
    schoolId !== undefined &&
    Number.isInteger(Number(schoolId)) &&
    Number(schoolId) > 0
  ) {
    params.school_id = Number(schoolId);
  }
  return params;
}

function parseStrictInt(rawValue) {
  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return null;
  }
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

// =============================================================================
// Auth & Tenancy Context Helper
// =============================================================================

export function resolveResultConfigAuthContext(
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

  const canManageResultSettings = safePermissions.includes("manage_result_settings");
  const canManagePsychomotorSkills = safePermissions.includes("manage_psychomotor_skills");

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
    canManageResultSettings,
    canManagePsychomotorSkills,
    canAccessResultConfig: canManageResultSettings || canManagePsychomotorSkills,
    targetSchool,
    targetSchoolId,
  };
}

// =============================================================================
// Validation Helpers
// =============================================================================

export function validateAssessmentWeightsForm(caRaw, examRaw) {
  const caTrimmed = String(caRaw ?? "").trim();
  const examTrimmed = String(examRaw ?? "").trim();

  const errors = {
    ca_weight: "",
    exam_weight: "",
    total: "",
  };

  const caVal = parseStrictInt(caTrimmed);
  const examVal = parseStrictInt(examTrimmed);

  if (!caTrimmed) {
    errors.ca_weight = "CA Weight is required (1–99).";
  } else if (caVal === null) {
    errors.ca_weight = "CA Weight must be a whole integer between 1 and 99.";
  } else if (caVal < 1 || caVal > 99) {
    errors.ca_weight = "CA Weight must be between 1 and 99.";
  }

  if (!examTrimmed) {
    errors.exam_weight = "Exam Weight is required (1–99).";
  } else if (examVal === null) {
    errors.exam_weight = "Exam Weight must be a whole integer between 1 and 99.";
  } else if (examVal < 1 || examVal > 99) {
    errors.exam_weight = "Exam Weight must be between 1 and 99.";
  }

  const liveTotal =
    caVal !== null && examVal !== null ? caVal + examVal : null;

  if (!errors.ca_weight && !errors.exam_weight && liveTotal !== 100) {
    errors.total = `CA Weight and Exam Weight must add up to 100 (currently ${liveTotal}).`;
  }

  const isValid =
    !errors.ca_weight && !errors.exam_weight && !errors.total;

  return {
    isValid,
    liveTotal,
    errors,
    values: isValid ? { ca_weight: caVal, exam_weight: examVal } : null,
  };
}

export function validateGradingBandForm(
  formValues,
  existingBands = [],
  editingBandId = null
) {
  const safeBands = Array.isArray(existingBands) ? existingBands : [];
  const gradeClean = String(formValues?.grade ?? "").trim();
  const remarkClean = String(formValues?.remark ?? "").trim();
  const minVal = parseStrictInt(formValues?.min_score);
  const maxVal = parseStrictInt(formValues?.max_score);
  const orderVal = parseStrictInt(formValues?.display_order);

  const errors = {
    grade: "",
    min_score: "",
    max_score: "",
    remark: "",
    display_order: "",
  };

  if (!gradeClean) {
    errors.grade = "Grade is required.";
  } else if (gradeClean.length > 50) {
    errors.grade = "Grade must not exceed 50 characters.";
  } else {
    const duplicate = safeBands.find(
      (b) =>
        b.id !== editingBandId &&
        String(b.grade || "").trim().toLowerCase() === gradeClean.toLowerCase()
    );
    if (duplicate) {
      errors.grade = `Grade '${gradeClean}' already exists in this school's grading scale.`;
    }
  }

  if (String(formValues?.min_score ?? "").trim() === "") {
    errors.min_score = "Minimum score is required (0–100).";
  } else if (minVal === null || minVal < 0 || minVal > 100) {
    errors.min_score = "Minimum score must be a whole integer between 0 and 100.";
  }

  if (String(formValues?.max_score ?? "").trim() === "") {
    errors.max_score = "Maximum score is required (0–100).";
  } else if (maxVal === null || maxVal < 0 || maxVal > 100) {
    errors.max_score = "Maximum score must be a whole integer between 0 and 100.";
  }

  if (!errors.min_score && !errors.max_score) {
    if (minVal > maxVal) {
      errors.min_score = `Minimum score (${minVal}) cannot exceed Maximum score (${maxVal}).`;
    } else {
      const overlap = safeBands.find(
        (b) =>
          b.id !== editingBandId &&
          b.min_score <= maxVal &&
          minVal <= b.max_score
      );
      if (overlap) {
        errors.max_score = `Score range ${minVal}–${maxVal} overlaps with grade '${overlap.grade}' (${overlap.min_score}–${overlap.max_score}).`;
      }
    }
  }

  if (!remarkClean) {
    errors.remark = "Remark is required.";
  } else if (remarkClean.length > 100) {
    errors.remark = "Remark must not exceed 100 characters.";
  }

  const maxOrder = editingBandId ? safeBands.length : safeBands.length + 1;
  if (String(formValues?.display_order ?? "").trim() === "") {
    errors.display_order = "Display order is required.";
  } else if (orderVal === null || orderVal < 1) {
    errors.display_order = "Display order must be a positive integer.";
  } else if (safeBands.length === 0 && !editingBandId && orderVal !== 1) {
    errors.display_order = "Display order must be 1 for the first grading band.";
  } else if (orderVal > maxOrder) {
    errors.display_order = `Display order must be between 1 and ${maxOrder}.`;
  }

  const isValid =
    !errors.grade &&
    !errors.min_score &&
    !errors.max_score &&
    !errors.remark &&
    !errors.display_order;

  return {
    isValid,
    errors,
    values: isValid
      ? {
          grade: gradeClean,
          min_score: minVal,
          max_score: maxVal,
          remark: remarkClean,
          display_order: orderVal,
        }
      : null,
  };
}

export function validatePsychomotorSkillForm(
  formValues,
  existingSkills = [],
  editingSkillId = null
) {
  const safeSkills = Array.isArray(existingSkills) ? existingSkills : [];
  const nameClean = String(formValues?.name ?? "").trim();

  const errors = { name: "" };

  if (!nameClean) {
    errors.name = "Skill name is required.";
  } else if (nameClean.length > 100) {
    errors.name = "Skill name must not exceed 100 characters.";
  } else {
    const duplicate = safeSkills.find(
      (s) =>
        s.id !== editingSkillId &&
        String(s.name || "").trim().toLowerCase() === nameClean.toLowerCase()
    );
    if (duplicate) {
      errors.name = `Psychomotor skill '${nameClean}' already exists for this school.`;
    }
  }

  const isValid = !errors.name;
  return {
    isValid,
    errors,
    values: isValid
      ? {
          name: nameClean,
          is_active:
            typeof formValues?.is_active === "boolean"
              ? formValues.is_active
              : true,
        }
      : null,
  };
}

// =============================================================================
// Result Configuration & Assessment Weights Endpoints
// =============================================================================

/**
 * GET /api/academic/result-configuration
 */
export async function getResultConfiguration({ schoolId, signal } = {}) {
  const response = await apiClient.get("/api/academic/result-configuration", {
    params: buildSchoolParams(schoolId),
    signal,
  });
  return response.data;
}

/**
 * PATCH /api/academic/result-configuration
 * Updates (or initializes) school CA and Exam assessment weights independently.
 */
export async function updateAssessmentWeights(
  { schoolId, ca_weight, exam_weight },
  { signal } = {}
) {
  const body = {
    ca_weight: Number(ca_weight),
    exam_weight: Number(exam_weight),
  };

  const response = await apiClient.patch(
    "/api/academic/result-configuration",
    body,
    {
      params: buildSchoolParams(schoolId),
      signal,
    }
  );
  return response.data;
}

// =============================================================================
// Grading Bands Endpoints
// =============================================================================

/**
 * GET /api/academic/result-grading-bands
 */
export async function listGradingBands({ schoolId, signal } = {}) {
  const response = await apiClient.get("/api/academic/result-grading-bands", {
    params: buildSchoolParams(schoolId),
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * POST /api/academic/result-grading-bands
 */
export async function createGradingBand(
  { schoolId, grade, min_score, max_score, remark, display_order },
  { signal } = {}
) {
  const response = await apiClient.post(
    "/api/academic/result-grading-bands",
    {
      grade: String(grade).trim(),
      min_score: Number(min_score),
      max_score: Number(max_score),
      remark: String(remark).trim(),
      display_order: Number(display_order),
    },
    {
      params: buildSchoolParams(schoolId),
      signal,
    }
  );
  return response.data;
}

/**
 * PATCH /api/academic/result-grading-bands/<id>
 */
export async function updateGradingBand(bandId, payload, { signal } = {}) {
  const body = {};
  if (payload?.grade !== undefined) {
    body.grade = String(payload.grade).trim();
  }
  if (payload?.min_score !== undefined) {
    body.min_score = Number(payload.min_score);
  }
  if (payload?.max_score !== undefined) {
    body.max_score = Number(payload.max_score);
  }
  if (payload?.remark !== undefined) {
    body.remark = String(payload.remark).trim();
  }
  if (payload?.display_order !== undefined) {
    body.display_order = Number(payload.display_order);
  }

  const response = await apiClient.patch(
    `/api/academic/result-grading-bands/${Number(bandId)}`,
    body,
    { signal }
  );
  return response.data;
}

/**
 * DELETE /api/academic/result-grading-bands/<id>
 */
export async function deleteGradingBand(bandId, { signal } = {}) {
  await apiClient.delete(`/api/academic/result-grading-bands/${Number(bandId)}`, {
    signal,
  });
}

// =============================================================================
// Psychomotor Skills Endpoints
// =============================================================================

/**
 * GET /api/academic/psychomotor-skills
 */
export async function listPsychomotorSkills({
  schoolId,
  isActive,
  signal,
} = {}) {
  const params = buildSchoolParams(schoolId);
  if (typeof isActive === "boolean") {
    params.is_active = isActive ? "true" : "false";
  }

  const response = await apiClient.get("/api/academic/psychomotor-skills", {
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

/**
 * POST /api/academic/psychomotor-skills
 */
export async function createPsychomotorSkill(
  { schoolId, name, is_active = true },
  { signal } = {}
) {
  const response = await apiClient.post(
    "/api/academic/psychomotor-skills",
    {
      name: String(name).trim(),
      is_active: Boolean(is_active),
    },
    {
      params: buildSchoolParams(schoolId),
      signal,
    }
  );
  return response.data;
}

/**
 * PATCH /api/academic/psychomotor-skills/<id>
 */
export async function updatePsychomotorSkill(
  skillId,
  payload,
  { signal } = {}
) {
  const body = {};
  if (payload?.name !== undefined) {
    body.name = String(payload.name).trim();
  }
  if (payload?.is_active !== undefined) {
    body.is_active = Boolean(payload.is_active);
  }

  const response = await apiClient.patch(
    `/api/academic/psychomotor-skills/${Number(skillId)}`,
    body,
    { signal }
  );
  return response.data;
}

/**
 * DELETE /api/academic/psychomotor-skills/<id>
 */
export async function deletePsychomotorSkill(skillId, { signal } = {}) {
  await apiClient.delete(`/api/academic/psychomotor-skills/${Number(skillId)}`, {
    signal,
  });
}
