import apiClient from "./apiClient";

/**
 * GET /api/schools
 * Lists schools owned by the authenticated SUPER_ADMIN.
 * Optional query param: { search }
 * Response: [{ id, name, email, phone, address, is_active }, ...]
 */
export async function getSchools({ search, signal } = {}) {
  const params = {};
  if (typeof search === "string" && search.trim()) {
    params.search = search.trim();
  }

  const response = await apiClient.get("/api/schools", {
    params,
    signal,
  });
  return response.data;
}

/**
 * GET /api/admin/school-registrations
 * Lists school registration applications for SUPER_ADMIN.
 * Optional query params: { status, page, perPage }
 * Response: { items, page, per_page, total, pages, pagination }
 */
export async function getSchoolRegistrations({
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
 * GET /api/schools/<school_id>
 * Retrieves details of a single school.
 * Response: { id, name, email, phone, address, is_active }
 */
export async function getSchoolById(schoolId, { signal } = {}) {
  const response = await apiClient.get(`/api/schools/${schoolId}`, {
    signal,
  });
  return response.data;
}

/**
 * POST /api/schools/<school_id>/deactivate
 * Deactivates an owned school without deleting records.
 * Response: { id, name, email, phone, address, is_active: false }
 */
export async function deactivateSchool(schoolId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/schools/${schoolId}/deactivate`,
    undefined,
    { signal }
  );
  return response.data;
}

/**
 * POST /api/schools/<school_id>/reactivate
 * Reactivates an owned deactivated school.
 * Response: { id, name, email, phone, address, is_active: true }
 */
export async function reactivateSchool(schoolId, { signal } = {}) {
  const response = await apiClient.post(
    `/api/schools/${schoolId}/reactivate`,
    undefined,
    { signal }
  );
  return response.data;
}
