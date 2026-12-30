import apiClient from "./apiClient";

export const SCRATCH_CARD_STATUSES = {
  ACTIVE: "ACTIVE",
  REVOKED: "REVOKED",
};

export const VALID_SCRATCH_CARD_STATUS_LIST = [
  SCRATCH_CARD_STATUSES.ACTIVE,
  SCRATCH_CARD_STATUSES.REVOKED,
];

export const SCRATCH_CARD_PERMISSION = "print_scratch_cards";
export const MAX_SCRATCH_CARD_GENERATION_BATCH = 2000;
export const MAX_SCRATCH_CARD_REPRINT_BATCH = 100;
export const MAX_SCRATCH_CARD_LIST_PER_PAGE = 100;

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
// Authorization & Ownership Resolution (Platform SUPER_ADMIN Only)
// =============================================================================

export function resolveScratchCardAuthContext(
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

  // Backend enforces platform-level SUPER_ADMIN (school_id IS NULL) plus
  // explicit print_scratch_cards permission and target school ownership.
  const isPlatformSuperAdmin =
    safeRoles.includes("SUPER_ADMIN") &&
    (user?.school_id === null || user?.school_id === undefined);

  const hasPermission = safePermissions.includes(SCRATCH_CARD_PERMISSION);
  const canManageScratchCards = isPlatformSuperAdmin && hasPermission;

  const targetSchool =
    canManageScratchCards && activeSchool && activeSchool.id
      ? activeSchool
      : null;

  return {
    userId: user?.id ?? null,
    roles: safeRoles,
    permissions: safePermissions,
    isPlatformSuperAdmin,
    hasPermission,
    canManageScratchCards,
    targetSchool,
    targetSchoolId: targetSchool?.id ?? null,
  };
}

// =============================================================================
// Scratch Card Endpoints
// =============================================================================

/**
 * GET /api/scratch-cards
 * Returns an array of ScratchCard metadata dictionaries matching filters & page.
 * Plaintext PINs are never returned from this endpoint.
 */
export async function listScratchCards({
  schoolId,
  studentId,
  schoolClassId,
  academicSessionId,
  academicTermId,
  status,
  page = 1,
  perPage = 50,
  signal,
} = {}) {
  const params = {};

  const parsedSchoolId = buildOptionalPositiveInt(schoolId);
  if (parsedSchoolId) {
    params.school_id = parsedSchoolId;
  }

  const parsedStudentId = buildOptionalPositiveInt(studentId);
  if (parsedStudentId) {
    params.student_id = parsedStudentId;
  }

  const parsedClassId = buildOptionalPositiveInt(schoolClassId);
  if (parsedClassId) {
    params.school_class_id = parsedClassId;
  }

  const parsedSessionId = buildOptionalPositiveInt(academicSessionId);
  if (parsedSessionId) {
    params.academic_session_id = parsedSessionId;
  }

  const parsedTermId = buildOptionalPositiveInt(academicTermId);
  if (parsedTermId) {
    params.academic_term_id = parsedTermId;
  }

  if (typeof status === "string" && status.trim()) {
    const cleanStatus = status.trim().toUpperCase();
    if (!VALID_SCRATCH_CARD_STATUS_LIST.includes(cleanStatus)) {
      throw new Error(
        `Invalid status filter: ${status}. Expected ACTIVE or REVOKED.`
      );
    }
    params.status = cleanStatus;
  }

  params.page = parsePositiveInt(page, "page");
  params.per_page = Math.min(
    MAX_SCRATCH_CARD_LIST_PER_PAGE,
    parsePositiveInt(perPage, "perPage")
  );

  const response = await apiClient.get("/api/scratch-cards", {
    params,
    signal,
  });

  return Array.isArray(response.data) ? response.data : [];
}

/**
 * GET /api/scratch-cards/<card_id>
 * Retrieves safe metadata & usage summary for a single scratch card.
 */
export async function getScratchCardById(cardId, { signal } = {}) {
  const validCardId = parsePositiveInt(cardId, "cardId");
  const response = await apiClient.get(`/api/scratch-cards/${validCardId}`, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/scratch-cards
 * Generates one reusable ACTIVE scratch card for a single student & session/term.
 * Returns { card, pin }.
 */
export async function generateScratchCard(
  { schoolId, studentId, academicSessionId, academicTermId },
  { signal } = {}
) {
  const payload = {
    student_id: parsePositiveInt(studentId, "studentId"),
    academic_session_id: parsePositiveInt(
      academicSessionId,
      "academicSessionId"
    ),
    academic_term_id: parsePositiveInt(academicTermId, "academicTermId"),
  };

  const validSchoolId = buildOptionalPositiveInt(schoolId);
  if (validSchoolId) {
    payload.school_id = validSchoolId;
  }

  const response = await apiClient.post("/api/scratch-cards", payload, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/scratch-cards/bulk
 * Generates reusable ACTIVE scratch cards for an explicit deduplicated list of student IDs.
 * Returns { count, items: [{ card, pin }, ...] }.
 */
export async function generateScratchCardsBulk(
  { schoolId, studentIds, academicSessionId, academicTermId },
  { signal } = {}
) {
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new Error("Select at least one student for bulk generation.");
  }

  const validStudentIds = Array.from(
    new Set(studentIds.map((id) => parsePositiveInt(id, "studentId")))
  );

  if (validStudentIds.length > MAX_SCRATCH_CARD_GENERATION_BATCH) {
    throw new Error(
      `Bulk generation cannot exceed ${MAX_SCRATCH_CARD_GENERATION_BATCH} students per request.`
    );
  }

  const payload = {
    student_ids: validStudentIds,
    academic_session_id: parsePositiveInt(
      academicSessionId,
      "academicSessionId"
    ),
    academic_term_id: parsePositiveInt(academicTermId, "academicTermId"),
  };

  const validSchoolId = buildOptionalPositiveInt(schoolId);
  if (validSchoolId) {
    payload.school_id = validSchoolId;
  }

  const response = await apiClient.post("/api/scratch-cards/bulk", payload, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/scratch-cards/roster
 * Generates reusable ACTIVE scratch cards for all eligible students in a class roster.
 * Accepts either schoolClassId OR both level & arm.
 * Returns { count, items: [{ card, pin }, ...] }.
 */
export async function generateScratchCardsForRoster(
  { schoolId, academicSessionId, academicTermId, schoolClassId, level, arm },
  { signal } = {}
) {
  const payload = {
    academic_session_id: parsePositiveInt(
      academicSessionId,
      "academicSessionId"
    ),
    academic_term_id: parsePositiveInt(academicTermId, "academicTermId"),
  };

  const validSchoolId = buildOptionalPositiveInt(schoolId);
  if (validSchoolId) {
    payload.school_id = validSchoolId;
  }

  const validClassId = buildOptionalPositiveInt(schoolClassId);
  if (validClassId) {
    payload.school_class_id = validClassId;
  } else {
    const cleanLevel = typeof level === "string" ? level.trim() : "";
    const cleanArm = typeof arm === "string" ? arm.trim() : "";
    if (!cleanLevel || !cleanArm) {
      throw new Error(
        "Provide either a class selection or both class level and arm."
      );
    }
    payload.level = cleanLevel;
    payload.arm = cleanArm;
  }

  const response = await apiClient.post("/api/scratch-cards/roster", payload, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/scratch-cards/school
 * Generates reusable ACTIVE scratch cards across an entire school for one session/term.
 * Backend skips students already holding an ACTIVE card for that exact school/session/term
 * and reports skipped_existing & skipped_ineligible with reasons.
 */
export async function generateScratchCardsForSchool(
  { schoolId, academicSessionId, academicTermId },
  { signal } = {}
) {
  const payload = {
    academic_session_id: parsePositiveInt(
      academicSessionId,
      "academicSessionId"
    ),
    academic_term_id: parsePositiveInt(academicTermId, "academicTermId"),
  };

  const validSchoolId = buildOptionalPositiveInt(schoolId);
  if (validSchoolId) {
    payload.school_id = validSchoolId;
  }

  const response = await apiClient.post("/api/scratch-cards/school", payload, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/scratch-cards/<card_id>/replace
 * Backend enforces an empty body; returns { card, pin } for the fresh ACTIVE replacement.
 */
export async function replaceScratchCard(cardId, { signal } = {}) {
  const validCardId = parsePositiveInt(cardId, "cardId");
  const response = await apiClient.post(
    `/api/scratch-cards/${validCardId}/replace`,
    undefined,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/scratch-cards/<card_id>/revoke
 * Backend enforces an empty body; returns updated REVOKED card metadata.
 */
export async function revokeScratchCard(cardId, { signal } = {}) {
  const validCardId = parsePositiveInt(cardId, "cardId");
  const response = await apiClient.post(
    `/api/scratch-cards/${validCardId}/revoke`,
    undefined,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/scratch-cards/reprint
 * Retrieves credential-bearing ACTIVE cards for printing/reprinting.
 * - Explicit cardIds mode: cardIds (1..100), optional scope validation filters; omits page/per_page.
 * - Criteria mode: requires academicSessionId & academicTermId; supports optional schoolClassId, page, perPage.
 */
export async function reprintScratchCards(
  {
    schoolId,
    cardIds,
    academicSessionId,
    academicTermId,
    schoolClassId,
    page,
    perPage,
  } = {},
  { signal } = {}
) {
  const payload = {};

  const validSchoolId = buildOptionalPositiveInt(schoolId);
  if (validSchoolId) {
    payload.school_id = validSchoolId;
  }

  const hasExplicitIds = Array.isArray(cardIds) && cardIds.length > 0;
  if (hasExplicitIds) {
    const validIds = Array.from(
      new Set(cardIds.map((id) => parsePositiveInt(id, "cardId")))
    );
    if (validIds.length > MAX_SCRATCH_CARD_REPRINT_BATCH) {
      throw new Error(
        `Cannot reprint more than ${MAX_SCRATCH_CARD_REPRINT_BATCH} cards per request.`
      );
    }
    payload.card_ids = validIds;

    const validSessionId = buildOptionalPositiveInt(academicSessionId);
    const validTermId = buildOptionalPositiveInt(academicTermId);
    const validClassId = buildOptionalPositiveInt(schoolClassId);
    if (validSessionId) {
      payload.academic_session_id = validSessionId;
    }
    if (validTermId) {
      payload.academic_term_id = validTermId;
    }
    if (validClassId) {
      payload.school_class_id = validClassId;
    }
  } else {
    payload.academic_session_id = parsePositiveInt(
      academicSessionId,
      "academicSessionId"
    );
    payload.academic_term_id = parsePositiveInt(
      academicTermId,
      "academicTermId"
    );
    const validClassId = buildOptionalPositiveInt(schoolClassId);
    if (validClassId) {
      payload.school_class_id = validClassId;
    }
    if (page !== undefined && page !== null && page !== "") {
      payload.page = parsePositiveInt(page, "page");
    }
    if (perPage !== undefined && perPage !== null && perPage !== "") {
      payload.per_page = Math.min(
        MAX_SCRATCH_CARD_REPRINT_BATCH,
        parsePositiveInt(perPage, "perPage")
      );
    }
  }

  const response = await apiClient.post("/api/scratch-cards/reprint", payload, {
    signal,
  });
  return response.data;
}

// =============================================================================
// Formatting, Safe Dataset Aggregation & Client Filtering/Sorting Helpers
// =============================================================================

export function formatScratchCardSerial(cardId) {
  const num = Number(cardId);
  if (!Number.isInteger(num) || num <= 0) {
    return "—";
  }
  return `SC-${String(num).padStart(6, "0")}`;
}

export function formatPinForPrint(pin) {
  if (typeof pin !== "string") {
    return "";
  }
  const clean = pin.trim();
  if (/^\d{12}$/.test(clean)) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}`;
  }
  return clean;
}

export function formatScratchCardDateTime(isoValue, fallback = "—") {
  if (!isoValue) {
    return fallback;
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return fallback;
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

/**
 * Computes transparent summary statistics strictly over the loaded ScratchCard array.
 * Because GET /api/scratch-cards returns a bounded page array without server totals,
 * callers must present these metrics clearly as scope/page-bound figures.
 */
export function deriveLoadedScratchCardStats(cards = []) {
  const safeCards = Array.isArray(cards) ? cards : [];

  let activeCount = 0;
  let revokedCount = 0;
  let usedCount = 0;
  let unusedCount = 0;
  let totalRedemptions = 0;
  const groupMap = new Map();

  for (const card of safeCards) {
    if (!card || typeof card !== "object") {
      continue;
    }

    const usageCount = Number(card.usage_count ?? 0);
    const validUsage = Number.isFinite(usageCount) && usageCount > 0 ? usageCount : 0;

    if (card.status === SCRATCH_CARD_STATUSES.ACTIVE) {
      activeCount += 1;
    } else if (card.status === SCRATCH_CARD_STATUSES.REVOKED) {
      revokedCount += 1;
    }

    if (validUsage > 0) {
      usedCount += 1;
      totalRedemptions += validUsage;
    } else {
      unusedCount += 1;
    }

    const groupKey = `${card.academic_session_id ?? "0"}:${card.academic_term_id ?? "0"}`;
    let group = groupMap.get(groupKey);
    if (!group) {
      group = {
        key: groupKey,
        academic_session_id: card.academic_session_id ?? null,
        session_name: card.session_name || `Session #${card.academic_session_id || "—"}`,
        academic_term_id: card.academic_term_id ?? null,
        term_name: card.term_name || `Term #${card.academic_term_id || "—"}`,
        total: 0,
        active: 0,
        revoked: 0,
        used: 0,
        redemptions: 0,
      };
      groupMap.set(groupKey, group);
    }

    group.total += 1;
    if (card.status === SCRATCH_CARD_STATUSES.ACTIVE) {
      group.active += 1;
    } else if (card.status === SCRATCH_CARD_STATUSES.REVOKED) {
      group.revoked += 1;
    }
    if (validUsage > 0) {
      group.used += 1;
      group.redemptions += validUsage;
    }
  }

  return {
    totalLoaded: safeCards.length,
    activeCount,
    revokedCount,
    usedCount,
    unusedCount,
    totalRedemptions,
    sessionTermGroups: Array.from(groupMap.values()),
  };
}

export function filterAndSortScratchCards(
  cards = [],
  { searchQuery = "", sortBy = "created_desc" } = {}
) {
  const safeCards = Array.isArray(cards) ? cards : [];
  const q = typeof searchQuery === "string" ? searchQuery.trim().toLowerCase() : "";

  const filtered = q
    ? safeCards.filter((card) => {
        const serial = formatScratchCardSerial(card?.id).toLowerCase();
        const haystack = [
          card?.id !== undefined && card?.id !== null ? String(card.id) : "",
          serial,
          card?.student_name,
          card?.registration_number,
          card?.class_name,
          card?.session_name,
          card?.term_name,
          card?.status,
        ]
          .filter(Boolean)
          .map((item) => String(item).toLowerCase());

        return haystack.some((field) => field.includes(q));
      })
    : [...safeCards];

  filtered.sort((a, b) => {
    if (sortBy === "created_asc") {
      return String(a?.created_at || "").localeCompare(String(b?.created_at || "")) || (a?.id || 0) - (b?.id || 0);
    }
    if (sortBy === "usage_desc") {
      const diff = Number(b?.usage_count ?? 0) - Number(a?.usage_count ?? 0);
      return diff !== 0 ? diff : (b?.id || 0) - (a?.id || 0);
    }
    if (sortBy === "student_asc") {
      const nameDiff = String(a?.student_name || "").localeCompare(String(b?.student_name || ""));
      return nameDiff !== 0 ? nameDiff : (b?.id || 0) - (a?.id || 0);
    }
    if (sortBy === "status_asc") {
      const stDiff = String(a?.status || "").localeCompare(String(b?.status || ""));
      return stDiff !== 0 ? stDiff : (b?.id || 0) - (a?.id || 0);
    }
    // Default: newest first (matches backend order_by(created_at DESC, id DESC))
    return String(b?.created_at || "").localeCompare(String(a?.created_at || "")) || (b?.id || 0) - (a?.id || 0);
  });

  return filtered;
}
