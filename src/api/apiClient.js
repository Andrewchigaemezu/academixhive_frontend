import axios from "axios";

const ACCESS_TOKEN_STORAGE_KEY = "academixhive_access_token";

let memoryToken = null;
let isHandlingUnauthorized = false;

const authHandlers = {
  onUnauthorized: null,
  onPasswordChangeRequired: null,
  onSchoolDeactivated: null,
};

function resolveBaseUrl() {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (!raw || typeof raw !== "string") {
    return "http://localhost:5000";
  }

  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) {
    return "http://localhost:5000";
  }

  return trimmed.replace(/\/api$/i, "");
}

export function getAccessToken() {
  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      return window.sessionStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
    } catch {
      return memoryToken;
    }
  }
  return memoryToken;
}

export function setAccessToken(token) {
  memoryToken = token || null;
  isHandlingUnauthorized = false;

  if (typeof window !== "undefined" && window.sessionStorage) {
    try {
      if (token) {
        window.sessionStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
      } else {
        window.sessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
      }
    } catch {
      // Fallback to in-memory token only when sessionStorage is restricted.
    }
  }
}

export function clearAccessToken() {
  setAccessToken(null);
}

export function registerAuthInterceptorHandlers({
  onUnauthorized = null,
  onPasswordChangeRequired = null,
  onSchoolDeactivated = null,
} = {}) {
  authHandlers.onUnauthorized = onUnauthorized;
  authHandlers.onPasswordChangeRequired = onPasswordChangeRequired;
  authHandlers.onSchoolDeactivated = onSchoolDeactivated;
}

export function normalizeApiError(error) {
  if (error?.isNormalizedApiError) {
    return error;
  }

  if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
    return {
      message: "Request cancelled.",
      code: "REQUEST_CANCELLED",
      status: null,
      isCanceled: true,
      isNormalizedApiError: true,
    };
  }

  const response = error?.response;
  if (response) {
    const data = response.data;
    const message =
      (typeof data === "object" && data !== null && (data.error || data.msg || data.message)) ||
      (response.status === 401
        ? "Authentication required. Please sign in again."
        : response.status === 403
          ? "You do not have permission to perform this action."
          : "Request failed. Please try again.");

    const code =
      typeof data === "object" && data !== null && typeof data.code === "string"
        ? data.code
        : null;

    const coverage =
      typeof data === "object" &&
      data !== null &&
      data.coverage !== null &&
      typeof data.coverage === "object"
        ? {
            total_students: Number(data.coverage.total_students ?? 0),
            covered_students: Number(data.coverage.covered_students ?? 0),
            missing_students: Number(data.coverage.missing_students ?? 0),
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

  return {
    message: "Unable to connect to AcademixHive servers. Please check your connection and try again.",
    code: "NETWORK_ERROR",
    coverage: null,
    status: null,
    isCanceled: false,
    isNormalizedApiError: true,
  };
}

const PUBLIC_AUTH_REQUEST_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]);

function isPublicAuthRequest(url = "") {
  return Array.from(PUBLIC_AUTH_REQUEST_PATHS).some((path) =>
    String(url).includes(path)
  );
}

const apiClient = axios.create({
  baseURL: resolveBaseUrl(),
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const requestUrl = error?.config?.url || "";

    if (
      normalized.status === 401 &&
      !isPublicAuthRequest(requestUrl) &&
      !isHandlingUnauthorized
    ) {
      isHandlingUnauthorized = true;
      clearAccessToken();
      if (typeof authHandlers.onUnauthorized === "function") {
        authHandlers.onUnauthorized(normalized);
      }
    }

    if (normalized.status === 403) {
      if (
        normalized.code === "PASSWORD_CHANGE_REQUIRED" &&
        typeof authHandlers.onPasswordChangeRequired === "function"
      ) {
        authHandlers.onPasswordChangeRequired(normalized);
      } else if (
        normalized.code === "SCHOOL_DEACTIVATED" &&
        typeof authHandlers.onSchoolDeactivated === "function"
      ) {
        authHandlers.onSchoolDeactivated(normalized);
      }
    }

    return Promise.reject(normalized);
  }
);

export default apiClient;
