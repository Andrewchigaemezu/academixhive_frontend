import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { createServer } from "vite";

let viteServer;

async function loadFrontendModules() {
  if (!viteServer) {
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: "custom",
      logLevel: "silent",
    });
  }

  const [
    apiClientMod,
    authApiMod,
    authThunksMod,
    authSliceMod,
    resetPageMod,
    resetCompMod,
    forgotCompMod,
    loginCompMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/authApi.js"),
    viteServer.ssrLoadModule("/src/features/auth/authThunks.js"),
    viteServer.ssrLoadModule("/src/features/auth/authSlice.js"),
    viteServer.ssrLoadModule("/src/pages/ResetPasswordPage.jsx"),
    viteServer.ssrLoadModule("/src/components/ResetPassword/ResetPassword.jsx"),
    viteServer.ssrLoadModule("/src/components/ForgotPassword/ForgotPassword.jsx"),
    viteServer.ssrLoadModule("/src/components/Login/Login.jsx"),
  ]);

  return {
    apiClient: apiClientMod.default,
    authApi: authApiMod,
    authThunks: authThunksMod,
    authSlice: authSliceMod,
    resetPage: resetPageMod,
    ResetPassword: resetCompMod.default,
    ForgotPassword: forgotCompMod.default,
    Login: loginCompMod.default,
  };
}

test.after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function createMockStore(initialAuthOverrides = {}) {
  const listeners = new Set();
  const baseAuth = {
    user: null,
    activeSchool: null,
    accessToken: null,
    roles: [],
    permissions: [],
    status: "unauthenticated",
    isInitialized: true,
    initialLoading: false,
    loginLoading: false,
    forgotPasswordLoading: false,
    resetPasswordLoading: false,
    changePasswordLoading: false,
    mustChangePassword: false,
    schoolDeactivated: false,
    error: null,
    ...initialAuthOverrides,
  };

  let state = { auth: baseAuth };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch: (actionOrThunk) => {
      if (typeof actionOrThunk === "function") {
        return actionOrThunk(
          (inner) => {
            if (typeof inner === "function") {
              return inner(state.auth, state);
            }
            return inner;
          },
          () => state
        );
      }
      return actionOrThunk;
    },
  };
}

test("API contract & thunk flow: forgotPassword and resetPassword use expected endpoints and preserve non-auth state", async () => {
  const { apiClient, authApi, authThunks, authSlice } = await loadFrontendModules();

  const recordedCalls = [];
  const origAdapter = apiClient.defaults.adapter;
  apiClient.defaults.adapter = async (config) => {
    recordedCalls.push({
      method: (config.method || "").toUpperCase(),
      url: config.url,
      data: JSON.parse(config.data),
    });

    if (config.url === "/api/auth/forgot-password") {
      return {
        data: {
          message:
            "If an account is associated with this email, a recovery code has been sent.",
        },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    }

    if (config.url === "/api/auth/reset-password") {
      return {
        data: { message: "Password reset successfully." },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    }

    throw new Error(`Unexpected URL called in test: ${config.url}`);
  };

  try {
    const fpResp = await authApi.forgotPasswordRequest({
      email: "user@school.edu",
    });
    assert.equal(
      fpResp.message,
      "If an account is associated with this email, a recovery code has been sent."
    );

    const rpResp = await authApi.resetPasswordRequest({
      email: "user@school.edu",
      code: "123456",
      new_password: "NewPassword123",
    });
    assert.equal(rpResp.message, "Password reset successfully.");

    assert.deepEqual(recordedCalls, [
      {
        method: "POST",
        url: "/api/auth/forgot-password",
        data: { email: "user@school.edu" },
      },
      {
        method: "POST",
        url: "/api/auth/reset-password",
        data: {
          email: "user@school.edu",
          code: "123456",
          new_password: "NewPassword123",
        },
      },
    ]);

    // Reducer verifies resetPasswordFulfilled leaves user unauthenticated and stores no codes/passwords
    const reducer = authSlice.default;
    let sliceState = reducer(undefined, authSlice.forgotPasswordPending());
    assert.equal(sliceState.forgotPasswordLoading, true);
    sliceState = reducer(sliceState, authSlice.forgotPasswordFulfilled());
    assert.equal(sliceState.forgotPasswordLoading, false);
    assert.equal(sliceState.error, null);

    sliceState = reducer(sliceState, authSlice.resetPasswordPending());
    assert.equal(sliceState.resetPasswordLoading, true);
    sliceState = reducer(sliceState, authSlice.resetPasswordFulfilled());
    assert.equal(sliceState.resetPasswordLoading, false);
    assert.equal(sliceState.status, "unauthenticated");
    assert.equal(sliceState.user, null);
    assert.equal(sliceState.accessToken, null);
    assert.equal("code" in sliceState, false);
    assert.equal("new_password" in sliceState, false);

    // Thunk dispatch preserves error message normalization on rejection
    apiClient.defaults.adapter = async (config) => {
      throw {
        response: {
          status: 400,
          data: { error: "Invalid or expired verification code." },
        },
        config,
      };
    };

    const dispatched = [];
    await assert.rejects(
      () =>
        authThunks.resetPassword({
          email: "user@school.edu",
          code: "000000",
          new_password: "NewPassword123",
        })((act) => dispatched.push(act)),
      (err) => err.message === "Invalid or expired verification code." && err.status === 400
    );
    assert.equal(dispatched[0].type, "auth/resetPasswordPending");
    assert.equal(dispatched[1].type, "auth/resetPasswordRejected");
  } finally {
    apiClient.defaults.adapter = origAdapter;
  }
});

test("ResetPasswordPage loader ignores URL email/code query params and renders direct or nav-state flows cleanly", async () => {
  const { resetPage, ForgotPassword, ResetPassword } = await loadFrontendModules();

  const loaderResult = await resetPage.loader({
    request: new Request(
      "http://localhost/reset-password?email=leak@school.edu&code=999999"
    ),
  });
  assert.equal(loaderResult, null);

  const store = createMockStore();

  // Direct render without navigation state leaves email empty and editable
  const directHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/reset-password"] },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/reset-password",
            element: React.createElement(ResetPassword),
          })
        )
      )
    )
  );
  assert.match(directHtml, /Email Address/);
  assert.match(directHtml, /Verification Code/);
  assert.match(directHtml, /New Password/);
  assert.match(directHtml, /Confirm New Password/);
  assert.match(directHtml, /Reset Password/);

  // Navigation-state render prepopulates email and shows generic anti-enumeration notice
  const navNotice =
    "If an eligible account exists for this email address, a password-reset code has been sent.";
  const navStateHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(
        MemoryRouter,
        {
          initialEntries: [
            {
              pathname: "/reset-password",
              state: {
                email: "principal@school.edu",
                noticeMessage: navNotice,
              },
            },
          ],
        },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/reset-password",
            element: React.createElement(resetPage.default),
          })
        )
      )
    )
  );
  assert.match(navStateHtml, /If an eligible account exists for this email address, a password-reset code has been sent\./);
  assert.match(navStateHtml, /Check Your Email/);
  assert.match(navStateHtml, /<input[^>]*name="email"/);
  assert.doesNotMatch(navStateHtml, /<input[^>]*name="email"[^>]*readonly/i);
  assert.doesNotMatch(navStateHtml, /<input[^>]*name="email"[^>]*disabled/i);
  assert.doesNotMatch(navStateHtml, /\?email=/);
  assert.doesNotMatch(navStateHtml, /\?code=/);

  // ForgotPassword renders submit control and keeps link clean without query secrets
  const forgotHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/forgot-password"] },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/forgot-password",
            element: React.createElement(ForgotPassword),
          })
        )
      )
    )
  );
  assert.match(forgotHtml, /Send Recovery Code/);
  assert.doesNotMatch(forgotHtml, /\?email=/);
  assert.doesNotMatch(forgotHtml, /\?code=/);

  // Loading state prevents duplicate submissions on both ForgotPassword and ResetPassword
  const forgotLoadingStore = createMockStore({ forgotPasswordLoading: true });
  const forgotLoadingHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store: forgotLoadingStore },
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/forgot-password"] },
        React.createElement(ForgotPassword)
      )
    )
  );
  assert.match(forgotLoadingHtml, /Sending recovery code\.\.\./);
  assert.match(forgotLoadingHtml, /disabled=""/);

  const resetLoadingStore = createMockStore({ resetPasswordLoading: true });
  const resetLoadingHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store: resetLoadingStore },
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/reset-password"] },
        React.createElement(ResetPassword, { initialEmail: "user@school.edu" })
      )
    )
  );
  assert.match(resetLoadingHtml, /Resetting password\.\.\./);
  assert.match(resetLoadingHtml, /disabled=""/);

  // API error state displays error alert and suppresses initial notice banner without crashing
  const resetErrorStore = createMockStore({
    error: { message: "Invalid or expired verification code.", status: 400 },
  });
  const resetErrorHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store: resetErrorStore },
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/reset-password"] },
        React.createElement(ResetPassword, {
          initialEmail: "user@school.edu",
          noticeMessage: navNotice,
        })
      )
    )
  );
  assert.match(resetErrorHtml, /Invalid or expired verification code\./);
  assert.doesNotMatch(resetErrorHtml, /Check Your Email/);
});

test("Login page displays post-reset success notification from navigation state and omits it on clean direct visit", async () => {
  const { Login } = await loadFrontendModules();
  const store = createMockStore();

  const successFeedback = {
    type: "success",
    title: "Password Reset Complete",
    message:
      "Your password has been reset successfully. You can now log in with your new password.",
  };

  const loginWithFeedbackHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(
        MemoryRouter,
        {
          initialEntries: [
            {
              pathname: "/login",
              state: { feedback: successFeedback },
            },
          ],
        },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/login",
            element: React.createElement(Login),
          })
        )
      )
    )
  );
  assert.match(loginWithFeedbackHtml, /Password Reset Complete/);
  assert.match(
    loginWithFeedbackHtml,
    /Your password has been reset successfully\. You can now log in with your new password\./
  );
  assert.match(loginWithFeedbackHtml, /Sign In to AcademixHive/);

  const cleanLoginHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/login"] },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: "/login",
            element: React.createElement(Login),
          })
        )
      )
    )
  );
  assert.doesNotMatch(
    cleanLoginHtml,
    /Your password has been reset successfully\./
  );
});
