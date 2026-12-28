import {
  clearAccessToken,
  getAccessToken,
  normalizeApiError,
  setAccessToken,
} from "../../api/apiClient";
import {
  changePasswordRequest,
  forgotPasswordRequest,
  getCurrentUserRequest,
  loginRequest,
  resetPasswordRequest,
} from "../../api/authApi";
import {
  changePasswordFulfilled,
  changePasswordPending,
  changePasswordRejected,
  clearAuthState,
  fetchCurrentUserFulfilled,
  fetchCurrentUserPending,
  fetchCurrentUserRejected,
  forgotPasswordFulfilled,
  forgotPasswordPending,
  forgotPasswordRejected,
  loginFulfilled,
  loginPending,
  loginRejected,
  resetPasswordFulfilled,
  resetPasswordPending,
  resetPasswordRejected,
} from "./authSlice";

let inFlightSessionPromise = null;

export function loginUser({ email, password }) {
  return async (dispatch) => {
    dispatch(loginPending());

    try {
      const loginData = await loginRequest({ email, password });
      const accessToken = loginData?.access_token;

      if (!accessToken) {
        const missingTokenError = {
          message: "Authentication response did not include an access token.",
          code: "INVALID_AUTH_RESPONSE",
          status: 500,
          isNormalizedApiError: true,
        };
        clearAccessToken();
        dispatch(loginRejected(missingTokenError));
        throw missingTokenError;
      }

      setAccessToken(accessToken);

      let user = loginData?.user || null;
      if (!user) {
        const meData = await getCurrentUserRequest();
        user = meData?.user || null;
      }

      if (!user) {
        const missingUserError = {
          message: "Unable to load authenticated user profile.",
          code: "INVALID_AUTH_RESPONSE",
          status: 500,
          isNormalizedApiError: true,
        };
        clearAccessToken();
        dispatch(loginRejected(missingUserError));
        throw missingUserError;
      }

      dispatch(loginFulfilled({ accessToken, user }));
      return { accessToken, user };
    } catch (error) {
      const normalized = normalizeApiError(error);
      clearAccessToken();
      dispatch(loginRejected(normalized));
      throw normalized;
    }
  };
}

export function fetchCurrentUser(options = {}) {
  return async (dispatch, getState) => {
    const token = getAccessToken();
    if (!token) {
      dispatch(clearAuthState());
      return null;
    }

    const currentAuth = getState().auth;
    if (
      !options.force &&
      currentAuth.isInitialized &&
      currentAuth.status === "authenticated" &&
      currentAuth.user
    ) {
      return currentAuth.user;
    }

    if (inFlightSessionPromise && !options.force) {
      return inFlightSessionPromise;
    }

    dispatch(fetchCurrentUserPending());

    const sessionTask = (async () => {
      try {
        const data = await getCurrentUserRequest({ signal: options.signal });
        const user = data?.user || null;

        if (!user) {
          throw {
            message: "Unable to verify authenticated session.",
            code: "INVALID_SESSION_RESPONSE",
            status: 401,
            isNormalizedApiError: true,
          };
        }

        dispatch(fetchCurrentUserFulfilled({ accessToken: token, user }));
        return user;
      } catch (error) {
        const normalized = normalizeApiError(error);
        if (normalized.isCanceled) {
          throw normalized;
        }
        clearAccessToken();
        dispatch(
          fetchCurrentUserRejected(
            normalized.status === 401 ? null : normalized
          )
        );
        return null;
      } finally {
        if (inFlightSessionPromise === sessionTask) {
          inFlightSessionPromise = null;
        }
      }
    })();

    inFlightSessionPromise = sessionTask;
    return sessionTask;
  };
}

export function ensureAuthInitialized(options = {}) {
  return async (dispatch, getState) => {
    const token = getAccessToken();
    const currentAuth = getState().auth;

    if (!token) {
      if (currentAuth.status !== "unauthenticated" || !currentAuth.isInitialized) {
        dispatch(clearAuthState());
      }
      return null;
    }

    if (currentAuth.isInitialized && currentAuth.status === "authenticated" && currentAuth.user) {
      return currentAuth.user;
    }

    return dispatch(fetchCurrentUser(options));
  };
}

export function forgotPassword({ email }) {
  return async (dispatch) => {
    dispatch(forgotPasswordPending());
    try {
      const data = await forgotPasswordRequest({ email });
      dispatch(forgotPasswordFulfilled());
      return data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      dispatch(forgotPasswordRejected(normalized));
      throw normalized;
    }
  };
}

export function resetPassword({ email, code, new_password }) {
  return async (dispatch) => {
    dispatch(resetPasswordPending());
    try {
      const data = await resetPasswordRequest({ email, code, new_password });
      dispatch(resetPasswordFulfilled());
      return data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      dispatch(resetPasswordRejected(normalized));
      throw normalized;
    }
  };
}

export function changePassword({ current_password, new_password }) {
  return async (dispatch) => {
    dispatch(changePasswordPending());
    try {
      const data = await changePasswordRequest({
        current_password,
        new_password,
      });
      dispatch(changePasswordFulfilled({ user: data?.user || null }));
      return data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      dispatch(changePasswordRejected(normalized));
      throw normalized;
    }
  };
}
