import apiClient from "./apiClient";

/**
 * POST /api/auth/login
 * Payload: { email, password }
 * Response: { access_token, user }
 */
export async function loginRequest({ email, password }, options = {}) {
  const response = await apiClient.post(
    "/api/auth/login",
    { email, password },
    { signal: options.signal }
  );
  return response.data;
}

/**
 * GET /api/auth/me
 * Response: { user }
 */
export async function getCurrentUserRequest(options = {}) {
  const response = await apiClient.get("/api/auth/me", {
    signal: options.signal,
  });
  return response.data;
}

/**
 * PATCH /api/auth/me
 * Allowed fields: { full_name?, phone? }
 * Response: { user }
 */
export async function updateCurrentUserRequest(payload, options = {}) {
  const response = await apiClient.patch("/api/auth/me", payload, {
    signal: options.signal,
  });
  return response.data;
}

/**
 * POST /api/auth/forgot-password
 * Payload: { email }
 * Response: { message }
 */
export async function forgotPasswordRequest({ email }, options = {}) {
  const response = await apiClient.post(
    "/api/auth/forgot-password",
    { email },
    { signal: options.signal }
  );
  return response.data;
}

/**
 * POST /api/auth/reset-password
 * Payload: { email, code, new_password }
 * Response: { message }
 */
export async function resetPasswordRequest(
  { email, code, new_password },
  options = {}
) {
  const response = await apiClient.post(
    "/api/auth/reset-password",
    { email, code, new_password },
    { signal: options.signal }
  );
  return response.data;
}

/**
 * POST /api/auth/change-password
 * Payload: { current_password, new_password }
 * Response: { message, user }
 */
export async function changePasswordRequest(
  { current_password, new_password },
  options = {}
) {
  const response = await apiClient.post(
    "/api/auth/change-password",
    { current_password, new_password },
    { signal: options.signal }
  );
  return response.data;
}
