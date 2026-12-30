import apiClient from "./apiClient";

export const ACCESS_CODE_STATUSES = {
  ACTIVE: "ACTIVE",
  RESERVED: "RESERVED",
  REDEEMED: "REDEEMED",
  REVOKED: "REVOKED",
  EXPIRED: "EXPIRED",
};

export const VALID_ACCESS_CODE_STATUS_LIST = [
  ACCESS_CODE_STATUSES.ACTIVE,
  ACCESS_CODE_STATUSES.RESERVED,
  ACCESS_CODE_STATUSES.REDEEMED,
  ACCESS_CODE_STATUSES.REVOKED,
  ACCESS_CODE_STATUSES.EXPIRED,
];

export const MAX_BULK_GENERATION_COUNT = 100;
export const MAX_REVOCATION_REASON_LENGTH = 1000;

/**
 * POST /api/admin/school-access-codes
 * Generates a single cryptographically secure single-use School Access Code.
 * Allowed JSON body fields: { expires_in_days? }
 * Response (201): {
 *   id, code, code_recoverable, issuer_id, status,
 *   expires_at, created_at, security_notice
 * }
 */
export async function generateSchoolAccessCode(
  { expiresInDays = null } = {},
  { signal } = {}
) {
  const payload = {};

  if (expiresInDays !== null && expiresInDays !== undefined && expiresInDays !== "") {
    payload.expires_in_days = expiresInDays;
  }

  const response = await apiClient.post("/api/admin/school-access-codes", payload, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/admin/school-access-codes/bulk
 * Atomically generates multiple independent single-use School Access Codes.
 * Allowed JSON body fields: { count, expires_in_days? }
 * Response (201): {
 *   count, issuer_id, expires_at, items: [...], security_notice
 * }
 */
export async function generateSchoolAccessCodesBulk(
  { count = 1, expiresInDays = null } = {},
  { signal } = {}
) {
  const payload = {
    count,
  };

  if (expiresInDays !== null && expiresInDays !== undefined && expiresInDays !== "") {
    payload.expires_in_days = expiresInDays;
  }

  const response = await apiClient.post("/api/admin/school-access-codes/bulk", payload, {
    signal,
  });
  return response.data;
}

/**
 * GET /api/admin/school-access-codes
 * Lists access codes issued by the authenticated SUPER_ADMIN with bounded pagination & status filter.
 * Allowed query params: { status, page, per_page }
 * Response (200): { items, page, per_page, total, pages }
 */
export async function listSchoolAccessCodes(
  { status, page = 1, perPage = 20 } = {},
  { signal } = {}
) {
  const params = {
    page,
    per_page: perPage,
  };

  if (typeof status === "string" && status.trim()) {
    params.status = status.trim().toUpperCase();
  }

  const response = await apiClient.get("/api/admin/school-access-codes", {
    params,
    signal,
  });
  return response.data;
}

/**
 * GET /api/admin/school-access-codes/<code_id>
 * Retrieves detailed single-use lifecycle metadata, recoverable plaintext code (null for legacy rows),
 * reservations, and redemption record.
 * Response (200): {
 *   id, code, code_recoverable, issuer_id, status, expires_at, created_at,
 *   reserved_at, redeemed_at, revoked_at, revocation_reason,
 *   is_expired, is_eligible, active_reservation, reservations, redemption
 * }
 */
export async function getSchoolAccessCodeById(codeId, { signal } = {}) {
  const response = await apiClient.get(`/api/admin/school-access-codes/${codeId}`, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/admin/school-access-codes/<code_id>/revoke
 * Revokes an unexpired ACTIVE or RESERVED access code issued by the caller.
 * Allowed body fields: { reason } OR { revocation_reason } (never both).
 * Response (200): { id, status, revoked_at, revocation_reason, message }
 */
export async function revokeSchoolAccessCode(
  codeId,
  { reason = null } = {},
  { signal } = {}
) {
  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  const payload = trimmedReason ? { reason: trimmedReason } : {};

  const response = await apiClient.post(
    `/api/admin/school-access-codes/${codeId}/revoke`,
    payload,
    { signal }
  );
  return response.data;
}

export function formatAccessCodeDateTime(isoValue, fallback = "—") {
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

export function formatIssuerLabel(issuerId, currentUser) {
  if (!issuerId) {
    return "—";
  }
  if (currentUser?.id && Number(currentUser.id) === Number(issuerId)) {
    return currentUser.full_name
      ? `${currentUser.full_name} (You)`
      : "You";
  }
  return "Super Admin";
}

export function canRevokeCode(code, currentUser) {
  if (!code || code.is_expired === true) {
    return false;
  }
  const revocableStatus =
    code.status === ACCESS_CODE_STATUSES.ACTIVE ||
    code.status === ACCESS_CODE_STATUSES.RESERVED;
  if (!revocableStatus) {
    return false;
  }
  if (
    currentUser?.id &&
    code.issuer_id &&
    Number(currentUser.id) !== Number(code.issuer_id)
  ) {
    return false;
  }
  return true;
}
