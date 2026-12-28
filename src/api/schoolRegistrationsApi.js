import apiClient from "./apiClient";

/**
 * POST /api/school-registrations/send-verification-code
 * Public endpoint to dispatch an applicant verification code.
 * Payload: { applicant_email }
 * Response: { message }
 */
export async function sendApplicantVerificationCode(
  { applicant_email },
  { signal } = {}
) {
  const response = await apiClient.post(
    "/api/school-registrations/send-verification-code",
    { applicant_email },
    { signal }
  );
  return response.data;
}

/**
 * POST /api/school-registrations/apply
 * Public endpoint to submit a school application.
 * Payload: {
 *   school_name, school_email, school_phone, school_address,
 *   applicant_name, applicant_email, applicant_phone,
 *   verification_code, access_code?
 * }
 * Response (201): { id, school_name, school_email, school_phone, school_address, applicant_name, applicant_email, applicant_phone, status, created_at }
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
    verification_code: payload.verification_code,
  };
  if (typeof payload.access_code === "string" && payload.access_code.trim()) {
    body.access_code = payload.access_code.trim();
  }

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
