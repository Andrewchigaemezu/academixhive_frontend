import apiClient from "./apiClient";
import { SCRATCH_CARD_COVERAGE_INCOMPLETE_CODE } from "./resultsApi";

export const REPORT_PERMISSIONS = {
  VIEW_BROADSHEETS: "view_broadsheets",
  VIEW_MASTER_SHEETS: "view_master_sheets",
  VIEW_RESULTS: "view_results",
};

export const BROADSHEET_DETAIL_LEVELS = {
  SUMMARY: "summary",
  FULL: "full",
};

export const VALID_BROADSHEET_DETAIL_LEVELS = [
  BROADSHEET_DETAIL_LEVELS.SUMMARY,
  BROADSHEET_DETAIL_LEVELS.FULL,
];

export const REPORT_EXPORT_FORMATS = {
  XLSX: "xlsx",
  CSV: "csv",
};

export const VALID_REPORT_EXPORT_FORMATS = [
  REPORT_EXPORT_FORMATS.XLSX,
  REPORT_EXPORT_FORMATS.CSV,
];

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

function normalizeDetailLevel(detailLevel = BROADSHEET_DETAIL_LEVELS.SUMMARY) {
  const cleaned =
    typeof detailLevel === "string" ? detailLevel.trim().toLowerCase() : "";
  if (!VALID_BROADSHEET_DETAIL_LEVELS.includes(cleaned)) {
    throw new Error(
      `Invalid detail_level '${detailLevel}'. Expected 'summary' or 'full'.`
    );
  }
  return cleaned;
}

function normalizeExportFormat(format = REPORT_EXPORT_FORMATS.XLSX) {
  const cleaned = typeof format === "string" ? format.trim().toLowerCase() : "";
  if (!VALID_REPORT_EXPORT_FORMATS.includes(cleaned)) {
    throw new Error(
      `Invalid format '${format}'. Expected 'xlsx' or 'csv'.`
    );
  }
  return cleaned;
}

function extractDownloadFilename(headers, fallbackFilename) {
  const disposition =
    headers?.["content-disposition"] || headers?.["Content-Disposition"] || "";
  if (typeof disposition === "string" && disposition) {
    const utf8Match = /filename\*=UTF-8''([^;\s]+)/i.exec(disposition);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1]);
      } catch {
        return utf8Match[1];
      }
    }
    const basicMatch = /filename="?([^";\n]+)"?/i.exec(disposition);
    if (basicMatch?.[1]) {
      return basicMatch[1].trim();
    }
  }
  return fallbackFilename;
}

async function parseBlobErrorResponse(response) {
  const fallbackMessage =
    response.status === 403
      ? "You do not have permission to export this report."
      : "Unable to export report.";

  let payload = null;
  if (response?.data instanceof Blob) {
    try {
      const text = await response.data.text();
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  } else if (response?.data && typeof response.data === "object") {
    payload = response.data;
  }

  const message =
    (payload && (payload.error || payload.msg || payload.message)) ||
    fallbackMessage;
  const code =
    payload && typeof payload.code === "string" ? payload.code : null;
  const coverage =
    payload?.coverage && typeof payload.coverage === "object"
      ? {
          total_students: Number(payload.coverage.total_students ?? 0),
          covered_students: Number(payload.coverage.covered_students ?? 0),
          missing_students: Number(payload.coverage.missing_students ?? 0),
        }
      : null;

  return {
    message: String(message),
    code,
    coverage,
    status: response.status,
    isCanceled: false,
    isNormalizedApiError: true,
  };
}

// =============================================================================
// Authorization & Tenant Context Resolution
// =============================================================================

export function resolveReportsAuthContext(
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

  const hasViewResults = safePermissions.includes(
    REPORT_PERMISSIONS.VIEW_RESULTS
  );
  const hasViewBroadsheets = safePermissions.includes(
    REPORT_PERMISSIONS.VIEW_BROADSHEETS
  );
  const hasViewMasterSheets = safePermissions.includes(
    REPORT_PERMISSIONS.VIEW_MASTER_SHEETS
  );

  // Backend MasterSheetService enforces ADMIN role (or SUPER_ADMIN) + view_results
  // + report-specific permission (view_broadsheets or view_master_sheets).
  const canViewBroadsheets = isAdminUser && hasViewResults && hasViewBroadsheets;
  const canViewMasterSheets =
    isAdminUser && hasViewResults && hasViewMasterSheets;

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
    hasViewResults,
    hasViewBroadsheets,
    hasViewMasterSheets,
    canViewBroadsheets,
    canViewMasterSheets,
    targetSchool,
    targetSchoolId,
  };
}

export function isReportCoverageBlockedError(error) {
  return Boolean(
    error &&
      error.status === 403 &&
      error.code === SCRATCH_CARD_COVERAGE_INCOMPLETE_CODE
  );
}

// =============================================================================
// Broadsheet Endpoints (/api/reports/broadsheet*)
// =============================================================================

/**
 * GET /api/reports/broadsheet
 * Required: school_class_id, academic_term_id
 * Optional: school_id, academic_session_id, detail_level ('summary' | 'full')
 */
export async function getBroadsheetReport({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  detailLevel = BROADSHEET_DETAIL_LEVELS.SUMMARY,
  signal,
} = {}) {
  const params = {
    school_class_id: parsePositiveInt(schoolClassId, "schoolClassId"),
    academic_term_id: parsePositiveInt(academicTermId, "academicTermId"),
    detail_level: normalizeDetailLevel(detailLevel),
  };

  const optionalSchoolId = buildOptionalPositiveInt(schoolId);
  if (optionalSchoolId) {
    params.school_id = optionalSchoolId;
  }

  const optionalSessionId = buildOptionalPositiveInt(academicSessionId);
  if (optionalSessionId) {
    params.academic_session_id = optionalSessionId;
  }

  const response = await apiClient.get("/api/reports/broadsheet", {
    params,
    signal,
  });
  return response.data;
}

/**
 * GET /api/reports/broadsheet/export
 * Downloads XLSX or CSV attachment generated authoritatively by backend.
 */
export async function exportBroadsheetReport({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  detailLevel = BROADSHEET_DETAIL_LEVELS.SUMMARY,
  format = REPORT_EXPORT_FORMATS.XLSX,
  signal,
} = {}) {
  const cleanDetailLevel = normalizeDetailLevel(detailLevel);
  const cleanFormat = normalizeExportFormat(format);
  const validClassId = parsePositiveInt(schoolClassId, "schoolClassId");
  const validTermId = parsePositiveInt(academicTermId, "academicTermId");

  const params = {
    school_class_id: validClassId,
    academic_term_id: validTermId,
    detail_level: cleanDetailLevel,
    format: cleanFormat,
  };

  const optionalSchoolId = buildOptionalPositiveInt(schoolId);
  if (optionalSchoolId) {
    params.school_id = optionalSchoolId;
  }

  const optionalSessionId = buildOptionalPositiveInt(academicSessionId);
  if (optionalSessionId) {
    params.academic_session_id = optionalSessionId;
  }

  const response = await apiClient.get("/api/reports/broadsheet/export", {
    params,
    responseType: "blob",
    validateStatus: (status) =>
      (status >= 200 && status < 300) || status === 400 || status === 403,
    signal,
  });

  if (response.status >= 400) {
    throw await parseBlobErrorResponse(response);
  }

  const fallbackName = `broadsheet_${cleanDetailLevel}_class_${validClassId}_term_${validTermId}.${cleanFormat}`;
  return {
    blob: response.data,
    filename: extractDownloadFilename(response.headers, fallbackName),
  };
}

// =============================================================================
// Master Sheet Endpoints (/api/reports/master-sheet*)
// =============================================================================

/**
 * GET /api/reports/master-sheet
 * Required: school_class_id, academic_term_id
 * Optional: school_id, academic_session_id
 */
export async function getMasterSheetReport({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  signal,
} = {}) {
  const params = {
    school_class_id: parsePositiveInt(schoolClassId, "schoolClassId"),
    academic_term_id: parsePositiveInt(academicTermId, "academicTermId"),
  };

  const optionalSchoolId = buildOptionalPositiveInt(schoolId);
  if (optionalSchoolId) {
    params.school_id = optionalSchoolId;
  }

  const optionalSessionId = buildOptionalPositiveInt(academicSessionId);
  if (optionalSessionId) {
    params.academic_session_id = optionalSessionId;
  }

  const response = await apiClient.get("/api/reports/master-sheet", {
    params,
    signal,
  });
  return response.data;
}

/**
 * GET /api/reports/master-sheet/export
 * Downloads XLSX or CSV attachment generated authoritatively by backend.
 */
export async function exportMasterSheetReport({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  format = REPORT_EXPORT_FORMATS.XLSX,
  signal,
} = {}) {
  const cleanFormat = normalizeExportFormat(format);
  const validClassId = parsePositiveInt(schoolClassId, "schoolClassId");
  const validTermId = parsePositiveInt(academicTermId, "academicTermId");

  const params = {
    school_class_id: validClassId,
    academic_term_id: validTermId,
    format: cleanFormat,
  };

  const optionalSchoolId = buildOptionalPositiveInt(schoolId);
  if (optionalSchoolId) {
    params.school_id = optionalSchoolId;
  }

  const optionalSessionId = buildOptionalPositiveInt(academicSessionId);
  if (optionalSessionId) {
    params.academic_session_id = optionalSessionId;
  }

  const response = await apiClient.get("/api/reports/master-sheet/export", {
    params,
    responseType: "blob",
    validateStatus: (status) =>
      (status >= 200 && status < 300) || status === 400 || status === 403,
    signal,
  });

  if (response.status >= 400) {
    throw await parseBlobErrorResponse(response);
  }

  const fallbackName = `mastersheet_class_${validClassId}_term_${validTermId}.${cleanFormat}`;
  return {
    blob: response.data,
    filename: extractDownloadFilename(response.headers, fallbackName),
  };
}

export function triggerReportFileDownload(blob, filename) {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    !(blob instanceof Blob)
  ) {
    return;
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename || "report.xlsx");
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

// =============================================================================
// Authoritative Display, Filtering & Sorting Helpers
// =============================================================================

export function formatReportValue(value, fallback = "—") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }
  return String(value);
}

export function formatPositionLabel(position, classSize) {
  if (position === null || position === undefined) {
    return "—";
  }
  const pos = Number(position);
  if (!Number.isInteger(pos) || pos <= 0) {
    return String(position);
  }
  const mod100 = pos % 100;
  let suffix = "th";
  if (mod100 < 11 || mod100 > 13) {
    if (pos % 10 === 1) suffix = "st";
    else if (pos % 10 === 2) suffix = "nd";
    else if (pos % 10 === 3) suffix = "rd";
  }
  return classSize ? `${pos}${suffix} / ${classSize}` : `${pos}${suffix}`;
}

export function filterAndSortReportEntries(
  entries = [],
  { searchQuery = "", accessFilter = "all", sortBy = "default" } = {}
) {
  const safeEntries = Array.isArray(entries) ? entries : [];
  const q =
    typeof searchQuery === "string" ? searchQuery.trim().toLowerCase() : "";

  const filtered = safeEntries.filter((entry) => {
    if (accessFilter === "blocked" && !entry?.is_access_blocked) {
      return false;
    }
    if (accessFilter === "unblocked" && entry?.is_access_blocked) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      entry?.registration_number,
      entry?.full_name,
      entry?.surname,
      entry?.first_name,
      entry?.other_name,
    ]
      .filter(Boolean)
      .map((item) => String(item).toLowerCase());
    return haystack.some((field) => field.includes(q));
  });

  if (sortBy === "default") {
    return filtered;
  }

  const copy = [...filtered];
  copy.sort((a, b) => {
    if (sortBy === "position_asc") {
      const pa = a?.position ?? Number.MAX_SAFE_INTEGER;
      const pb = b?.position ?? Number.MAX_SAFE_INTEGER;
      return pa - pb || (a?.student_id || 0) - (b?.student_id || 0);
    }
    if (sortBy === "total_desc") {
      const ta = a?.total_score ?? -Infinity;
      const tb = b?.total_score ?? -Infinity;
      return tb - ta || (a?.student_id || 0) - (b?.student_id || 0);
    }
    if (sortBy === "average_desc") {
      const aa = a?.final_average ?? -Infinity;
      const ab = b?.final_average ?? -Infinity;
      return ab - aa || (a?.student_id || 0) - (b?.student_id || 0);
    }
    if (sortBy === "name_asc") {
      return (
        String(a?.full_name || "").localeCompare(String(b?.full_name || "")) ||
        (a?.student_id || 0) - (b?.student_id || 0)
      );
    }
    return 0;
  });

  return copy;
}
