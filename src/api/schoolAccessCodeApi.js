import apiClient from "./apiClient";

export const ACCESS_CODE_STATUSES = {
  ACTIVE: "ACTIVE",
  EXHAUSTED: "EXHAUSTED",
  REVOKED: "REVOKED",
  EXPIRED: "EXPIRED",
};

export const VALID_ACCESS_CODE_STATUS_LIST = [
  ACCESS_CODE_STATUSES.ACTIVE,
  ACCESS_CODE_STATUSES.EXHAUSTED,
  ACCESS_CODE_STATUSES.REVOKED,
  ACCESS_CODE_STATUSES.EXPIRED,
];

export const MAX_REVOCATION_REASON_LENGTH = 1000;

/**
 * POST /api/admin/school-access-codes
 * Generates a cryptographically secure School Access Code for the authenticated SUPER_ADMIN.
 * Allowed JSON body fields: { max_uses?, expires_in_days? }
 * Response (201): {
 *   id, code (ONE-TIME PLAINTEXT), code_prefix, issuer_id, status,
 *   max_uses, times_redeemed, expires_at, created_at, security_notice
 * }
 */
export async function generateSchoolAccessCode(
  { maxUses = 1, expiresInDays = null } = {},
  { signal } = {}
) {
  const payload = {
    max_uses: maxUses,
  };

  if (expiresInDays !== null && expiresInDays !== undefined && expiresInDays !== "") {
    payload.expires_in_days = expiresInDays;
  }

  const response = await apiClient.post("/api/admin/school-access-codes", payload, {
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
 * Retrieves detailed metadata and redemption history for an access code issued by the caller.
 * Response (200): {
 *   id, code_prefix, issuer_id, status, max_uses, times_redeemed,
 *   expires_at, created_at, revoked_at, revocation_reason,
 *   last_redeemed_at, is_expired, is_eligible, redemptions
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
 * Revokes an access code issued by the caller.
 * Allowed body fields: { reason } OR { revocation_reason } (never both).
 * Response (200): { id, code_prefix, status, revoked_at, revocation_reason, message }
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

export function getRemainingUses(code) {
  const maxUses = Number(code?.max_uses);
  const redeemed = Number(code?.times_redeemed);
  if (!Number.isFinite(maxUses) || !Number.isFinite(redeemed)) {
    return null;
  }
  return Math.max(0, maxUses - redeemed);
}

export function formatIssuerLabel(issuerId, currentUser) {
  if (!issuerId) {
    return "—";
  }
  if (currentUser?.id && Number(currentUser.id) === Number(issuerId)) {
    return currentUser.full_name
      ? `${currentUser.full_name} (You · #${issuerId})`
      : `You (#${issuerId})`;
  }
  return `Admin #${issuerId}`;
}

export function canRevokeCode(code, currentUser) {
  if (!code || code.is_eligible !== true) {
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
