import { createSlice } from "@reduxjs/toolkit";
import { clearAccessToken, getAccessToken } from "../../api/apiClient";

const ACTIVE_SCHOOL_STORAGE_KEY = "academixhive_active_school";

function loadStoredActiveSchool(userId) {
  if (!userId || typeof window === "undefined" || !window.sessionStorage) {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_SCHOOL_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.userId === userId &&
      parsed.school &&
      typeof parsed.school === "object" &&
      parsed.school.id
    ) {
      return parsed.school;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredActiveSchool(userId, school) {
  if (typeof window === "undefined" || !window.sessionStorage) {
    return;
  }
  try {
    if (userId && school) {
      window.sessionStorage.setItem(
        ACTIVE_SCHOOL_STORAGE_KEY,
        JSON.stringify({ userId, school })
      );
    } else {
      window.sessionStorage.removeItem(ACTIVE_SCHOOL_STORAGE_KEY);
    }
  } catch {
    // Ignore sessionStorage restrictions.
  }
}

const initialToken = getAccessToken();

const initialState = {
  user: null,
  activeSchool: null,
  accessToken: initialToken,
  roles: [],
  permissions: [],
  status: initialToken ? "idle" : "unauthenticated",
  isInitialized: !initialToken,
  initialLoading: false,
  loginLoading: false,
  forgotPasswordLoading: false,
  resetPasswordLoading: false,
  changePasswordLoading: false,
  mustChangePassword: false,
  schoolDeactivated: false,
  error: null,
};

function syncUserDerivedFields(state, user) {
  state.user = user || null;
  state.roles = Array.isArray(user?.roles) ? user.roles : [];
  state.permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  state.mustChangePassword = Boolean(user?.must_change_password);
  state.schoolDeactivated =
    user?.school !== null &&
    user?.school !== undefined &&
    user.school.is_active === false;

  if (user?.school) {
    state.activeSchool = user.school;
    saveStoredActiveSchool(null, null);
  } else if (user?.id) {
    state.activeSchool = loadStoredActiveSchool(user.id);
  } else {
    state.activeSchool = null;
  }
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setActiveSchool(state, action) {
      const school = action.payload || null;
      if (state.user?.school) {
        return;
      }
      state.activeSchool = school;
      saveStoredActiveSchool(state.user?.id || null, school);
    },

    clearActiveSchool(state) {
      if (state.user?.school) {
        return;
      }
      state.activeSchool = null;
      saveStoredActiveSchool(null, null);
    },

    clearAuthError(state) {
      state.error = null;
    },

    clearAuthState(state) {
      clearAccessToken();
      saveStoredActiveSchool(null, null);
      state.user = null;
      state.activeSchool = null;
      state.accessToken = null;
      state.roles = [];
      state.permissions = [];
      state.status = "unauthenticated";
      state.isInitialized = true;
      state.initialLoading = false;
      state.loginLoading = false;
      state.mustChangePassword = false;
      state.schoolDeactivated = false;
      state.error = null;
    },

    sessionInvalidated(state, action) {
      clearAccessToken();
      saveStoredActiveSchool(null, null);
      state.user = null;
      state.activeSchool = null;
      state.accessToken = null;
      state.roles = [];
      state.permissions = [];
      state.status = "unauthenticated";
      state.isInitialized = true;
      state.initialLoading = false;
      state.mustChangePassword = false;
      state.error = action.payload || null;
    },

    markPasswordChangeRequired(state, action) {
      state.mustChangePassword = true;
      if (state.user) {
        state.user.must_change_password = true;
      }
      if (action.payload) {
        state.error = action.payload;
      }
    },

    markSchoolDeactivated(state, action) {
      clearAccessToken();
      saveStoredActiveSchool(null, null);
      state.user = null;
      state.activeSchool = null;
      state.accessToken = null;
      state.roles = [];
      state.permissions = [];
      state.status = "unauthenticated";
      state.isInitialized = true;
      state.initialLoading = false;
      state.loginLoading = false;
      state.mustChangePassword = false;
      state.schoolDeactivated = true;
      state.error = action.payload || null;
    },

    loginPending(state) {
      state.loginLoading = true;
      state.status = "loading";
      state.schoolDeactivated = false;
      state.error = null;
    },

    loginFulfilled(state, action) {
      const { accessToken, user } = action.payload;
      state.loginLoading = false;
      state.accessToken = accessToken;
      state.status = "authenticated";
      state.isInitialized = true;
      state.error = null;
      syncUserDerivedFields(state, user);
    },

    loginRejected(state, action) {
      const err = action.payload || null;
      state.loginLoading = false;
      state.user = null;
      state.activeSchool = null;
      state.accessToken = null;
      state.roles = [];
      state.permissions = [];
      state.status = "unauthenticated";
      state.isInitialized = true;
      state.mustChangePassword = false;
      state.schoolDeactivated = err?.code === "SCHOOL_DEACTIVATED";
      state.error = err;
    },

    fetchCurrentUserPending(state) {
      state.initialLoading = true;
      state.status = "loading";
      state.error = null;
    },

    fetchCurrentUserFulfilled(state, action) {
      const { accessToken, user } = action.payload;
      state.initialLoading = false;
      state.accessToken = accessToken;
      state.status = "authenticated";
      state.isInitialized = true;
      state.error = null;
      syncUserDerivedFields(state, user);
    },

    fetchCurrentUserRejected(state, action) {
      const err = action.payload || null;
      state.initialLoading = false;
      state.user = null;
      state.activeSchool = null;
      state.accessToken = null;
      state.roles = [];
      state.permissions = [];
      state.status = "unauthenticated";
      state.isInitialized = true;
      state.mustChangePassword = false;
      state.schoolDeactivated = err?.code === "SCHOOL_DEACTIVATED";
      state.error = err;
    },

    forgotPasswordPending(state) {
      state.forgotPasswordLoading = true;
      state.error = null;
    },

    forgotPasswordFulfilled(state) {
      state.forgotPasswordLoading = false;
      state.error = null;
    },

    forgotPasswordRejected(state, action) {
      state.forgotPasswordLoading = false;
      state.error = action.payload || null;
    },

    resetPasswordPending(state) {
      state.resetPasswordLoading = true;
      state.error = null;
    },

    resetPasswordFulfilled(state) {
      state.resetPasswordLoading = false;
      state.error = null;
    },

    resetPasswordRejected(state, action) {
      state.resetPasswordLoading = false;
      state.error = action.payload || null;
    },

    changePasswordPending(state) {
      state.changePasswordLoading = true;
      state.error = null;
    },

    changePasswordFulfilled(state, action) {
      state.changePasswordLoading = false;
      state.error = null;
      if (action.payload?.user) {
        syncUserDerivedFields(state, action.payload.user);
      } else {
        state.mustChangePassword = false;
        if (state.user) {
          state.user.must_change_password = false;
        }
      }
    },

    changePasswordRejected(state, action) {
      state.changePasswordLoading = false;
      state.error = action.payload || null;
    },
  },
});

export const {
  setActiveSchool,
  clearActiveSchool,
  clearAuthError,
  clearAuthState,
  sessionInvalidated,
  markPasswordChangeRequired,
  markSchoolDeactivated,
  loginPending,
  loginFulfilled,
  loginRejected,
  fetchCurrentUserPending,
  fetchCurrentUserFulfilled,
  fetchCurrentUserRejected,
  forgotPasswordPending,
  forgotPasswordFulfilled,
  forgotPasswordRejected,
  resetPasswordPending,
  resetPasswordFulfilled,
  resetPasswordRejected,
  changePasswordPending,
  changePasswordFulfilled,
  changePasswordRejected,
} = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) =>
  state.auth.status === "authenticated" && Boolean(state.auth.user);
export const selectUserRoles = (state) => state.auth.roles;
export const selectUserPermissions = (state) => state.auth.permissions;
export const selectMustChangePassword = (state) => state.auth.mustChangePassword;
export const selectSchoolDeactivated = (state) => state.auth.schoolDeactivated;
export const selectAuthError = (state) => state.auth.error;
export const selectActiveSchool = (state) => state.auth.activeSchool;
export const selectCanSwitchSchool = (state) =>
  Array.isArray(state.auth.roles) &&
  state.auth.roles.includes("SUPER_ADMIN") &&
  (state.auth.user?.school_id === null || state.auth.user?.school_id === undefined);

export default authSlice.reducer;
