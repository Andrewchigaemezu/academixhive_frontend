import apiClient from "./apiClient";

/**
 * POST /api/school-registrations/validate-access-code
 * Public endpoint to validate a single-use School Access Code without reserving it.
 * Payload: { access_code }
 * Response (200): { valid, status, expires_at }
 */
export async function validatePublicAccessCode(
  { access_code },
  { signal } = {}
) {
  const cleanCode =
    typeof access_code === "string" ? access_code.trim() : access_code;
  const response = await apiClient.post(
    "/api/school-registrations/validate-access-code",
    { access_code: cleanCode },
    { signal }
  );
  return response.data;
}

/**
 * POST /api/school-registrations/send-verification-code
 * Public endpoint to dispatch a Principal email verification OTP for a validated access code.
 * Payload: { applicant_email, access_code }
 * Response (200): { message }
 */
export async function sendApplicantVerificationCode(
  { applicant_email, access_code },
  { signal } = {}
) {
  const cleanEmail =
    typeof applicant_email === "string"
      ? applicant_email.trim().toLowerCase()
      : applicant_email;
  const cleanCode =
    typeof access_code === "string" ? access_code.trim() : access_code;

  const response = await apiClient.post(
    "/api/school-registrations/send-verification-code",
    {
      applicant_email: cleanEmail,
      access_code: cleanCode,
    },
    { signal }
  );
  return response.data;
}

/**
 * POST /api/school-registrations/verify-email
 * Public endpoint to verify the Principal email OTP and obtain a bound verification_token.
 * Payload: { applicant_email, access_code, verification_code }
 * Response (200): { verified, applicant_email, verification_token, expires_in_seconds }
 */
export async function verifyApplicantEmail(
  { applicant_email, access_code, verification_code },
  { signal } = {}
) {
  const cleanEmail =
    typeof applicant_email === "string"
      ? applicant_email.trim().toLowerCase()
      : applicant_email;
  const cleanCode =
    typeof access_code === "string" ? access_code.trim() : access_code;
  const cleanOtp =
    typeof verification_code === "string"
      ? verification_code.trim()
      : verification_code;

  const response = await apiClient.post(
    "/api/school-registrations/verify-email",
    {
      applicant_email: cleanEmail,
      access_code: cleanCode,
      verification_code: cleanOtp,
    },
    { signal }
  );
  return response.data;
}

/**
 * POST /api/school-registrations/apply
 * Public endpoint to submit a school registration application with a bound verification token.
 * Payload: {
 *   school_name, school_email, school_phone, school_address,
 *   applicant_name, applicant_email, applicant_phone,
 *   verification_token, access_code
 * }
 * Response (201): { id, school_name, school_email, school_phone, school_address, applicant_name, applicant_email, applicant_phone, status, principal_email_verified, principal_email_verified_at, access_code_id, created_at }
 */
export async function submitSchoolApplication(payload, { signal } = {}) {
  const body = {
    school_name: payload.school_name,
    school_email: payload.school_email,
    school_phone: payload.school_phone,
    school_address: payload.school_address,
    applicant_name: payload.applicant_name,
    applicant_email: payload.applicant_email,
    applicant_phone: payload.applicant_phone,
    verification_token: payload.verification_token,
    access_code:
      typeof payload.access_code === "string"
        ? payload.access_code.trim()
        : payload.access_code,
  };

  const response = await apiClient.post("/api/school-registrations/apply", body, {
    signal,
  });
  return response.data;
}

/**
 * GET /api/admin/school-registrations
 * Lists school registration applications for SUPER_ADMIN with bounded pagination.
 * Query params: { status, page, per_page }
 * Response: { items, page, per_page, total, pages, pagination }
 */
export async function getSchoolApplications({
  status,
  page = 1,
  perPage = 20,
  signal,
} = {}) {
  const params = {
    page,
    per_page: perPage,
  };
  if (typeof status === "string" && status.trim()) {
    params.status = status.trim().toUpperCase();
  }

  const response = await apiClient.get("/api/admin/school-registrations", {
    params,
    signal,
  });
  return response.data;
}

/**
 * GET /api/admin/school-registrations/<application_id>
 * Retrieves full administrative detail of a single school registration application.
 */
export async function getSchoolApplicationById(applicationId, { signal } = {}) {
  const response = await apiClient.get(
    `/api/admin/school-registrations/${applicationId}`,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/admin/school-registrations/<application_id>/approve
 * Approves a PENDING application, provisioning School & Principal account atomically.
 * Response: { approval_committed, email_sent, metadata_persisted, email_error, application, school, principal }
 */
export async function approveSchoolApplication(applicationId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/admin/school-registrations/${applicationId}/approve`,
    undefined,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/admin/school-registrations/<application_id>/reject
 * Rejects a PENDING application with a mandatory rejection_reason.
 * Payload: { rejection_reason }
 * Response: { message, application }
 */
export async function rejectSchoolApplication(
  applicationId,
  { rejection_reason },
  { signal } = {}
) {
  const response = await apiClient.post(
    `/api/admin/school-registrations/${applicationId}/reject`,
    { rejection_reason },
    { signal }
  );
  return response.data;
}

/**
 * POST /api/admin/school-registrations/<application_id>/resend-credentials
 * Rotates temporary password and re-dispatches Principal credentials for an APPROVED application.
 * Response: { password_updated, email_sent, metadata_persisted, email_error, application }
 */
export async function resendApplicationCredentials(
  applicationId,
  { signal } = {}
) {
  const response = await apiClient.post(
    `/api/admin/school-registrations/${applicationId}/resend-credentials`,
    undefined,
    { signal }
  );
  return response.data;
}

export function formatApplicationReference(id) {
  const num = Number(id);
  if (!Number.isFinite(num) || num <= 0) {
    return "Pending";
  }
  return `APP-${String(num).padStart(6, "0")}`;
}

export const REGISTRATION_STAGES = [
  {
    number: 1,
    key: "access_code",
    title: "Access Code",
    description: "Verify your school access code",
  },
  {
    number: 2,
    key: "email_verification",
    title: "Principal Email",
    description: "Verify principal email ownership",
  },
  {
    number: 3,
    key: "school_details",
    title: "School Details",
    description: "Complete institutional registration",
  },
];

export function canonicalizeAccessCode(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().toUpperCase();
}

export function normalizeEmailInput(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().toLowerCase();
}

export function createEmailVerificationSession({
  applicantEmail,
  accessCode,
  verificationToken,
  expiresInSeconds,
}) {
  const ttlSeconds = Number(expiresInSeconds);
  const expiresAtMs =
    Number.isFinite(ttlSeconds) && ttlSeconds > 0
      ? Date.now() + ttlSeconds * 1000
      : null;

  return {
    applicantEmail,
    accessCode,
    verificationToken: verificationToken || "",
    expiresAtMs,
  };
}

export function isVerificationSessionExpired(
  emailVerification,
  nowMs = Date.now()
) {
  if (!emailVerification || !emailVerification.verificationToken) {
    return true;
  }
  if (typeof emailVerification.expiresAtMs === "number") {
    return nowMs >= emailVerification.expiresAtMs;
  }
  return false;
}

export function deriveStageProgress({
  accessCodeInput = "",
  verifiedAccessCode = null,
  applicantEmailInput = "",
  emailVerification = null,
  nowMs = null,
}) {
  const canonicalInputCode = canonicalizeAccessCode(accessCodeInput);
  const normalizedInputEmail = normalizeEmailInput(applicantEmailInput);

  const isStage1Complete = Boolean(
    verifiedAccessCode &&
      verifiedAccessCode.code &&
      canonicalInputCode === verifiedAccessCode.code
  );

  const isEmailExpired = Boolean(
    emailVerification &&
      (emailVerification.isExpired ||
        (typeof nowMs === "number" &&
          isVerificationSessionExpired(emailVerification, nowMs)))
  );

  const isStage2Complete = Boolean(
    isStage1Complete &&
      emailVerification &&
      emailVerification.verificationToken &&
      !isEmailExpired &&
      canonicalInputCode === emailVerification.accessCode &&
      normalizedInputEmail === emailVerification.applicantEmail
  );

  const activeStage = !isStage1Complete ? 1 : !isStage2Complete ? 2 : 3;

  return {
    isStage1Complete,
    isStage2Complete,
    isEmailExpired,
    activeStage,
    stages: REGISTRATION_STAGES.map((stage) => {
      if (stage.number === 1) {
        return {
          ...stage,
          status: isStage1Complete ? "completed" : "active",
        };
      }
      if (stage.number === 2) {
        return {
          ...stage,
          status: isStage2Complete
            ? "completed"
            : isStage1Complete
              ? "active"
              : "locked",
        };
      }
      return {
        ...stage,
        status: isStage2Complete ? "active" : "locked",
      };
    }),
  };
}

export function isVerificationExpiryBackendError(message) {
  if (typeof message !== "string") {
    return false;
  }
  const lower = message.toLowerCase();
  return (
    lower.includes("verification session has expired") ||
    lower.includes("invalid or expired email verification") ||
    lower.includes("invalid verification token") ||
    lower.includes("already been used for a registration application") ||
    lower.includes("bound to a different access code") ||
    lower.includes("does not match the verified email address")
  );
}

export function isAccessCodeInvalidBackendError(message) {
  if (typeof message !== "string") {
    return false;
  }
  const lower = message.toLowerCase();
  return (
    lower.includes("invalid or ineligible access code") ||
    lower.includes("invalid access code") ||
    lower.includes("access code has expired") ||
    lower.includes("access code has been revoked") ||
    lower.includes("already reserved") ||
    lower.includes("already been redeemed")
  );
}
