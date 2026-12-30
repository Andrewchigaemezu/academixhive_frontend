import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

let viteServer;

async function loadModules() {
  if (!viteServer) {
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: "custom",
      logLevel: "silent",
    });
  }

  const [apiClientMod, regApiMod, publicAppMod] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/schoolRegistrationsApi.js"),
    viteServer.ssrLoadModule(
      "/src/components/PublicSchoolApplication/PublicSchoolApplication.jsx"
    ),
  ]);

  return {
    apiClient: apiClientMod.default,
    regApi: regApiMod,
    flow: regApiMod,
    PublicSchoolApplication: publicAppMod.default,
  };
}

test.after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

test("schoolRegistrationsApi reuses backend 3-stage public endpoints cleanly", async () => {
  const { apiClient, regApi } = await loadModules();
  const originalPost = apiClient.post;
  const calls = [];

  apiClient.post = async (url, payload, config) => {
    calls.push({ url, payload, config });
    if (url.endsWith("/validate-access-code")) {
      return { data: { valid: true, status: "ACTIVE", expires_at: null } };
    }
    if (url.endsWith("/send-verification-code")) {
      return { data: { message: "Verification code sent successfully." } };
    }
    if (url.endsWith("/verify-email")) {
      return {
        data: {
          verified: true,
          applicant_email: payload.applicant_email,
          verification_token: "signed-token-123",
          expires_in_seconds: 1800,
        },
      };
    }
    if (url.endsWith("/apply")) {
      return {
        data: {
          id: 42,
          school_name: payload.school_name,
          school_email: payload.school_email,
          applicant_name: payload.applicant_name,
          applicant_email: payload.applicant_email,
          status: "PENDING",
          principal_email_verified: true,
          access_code_id: 9,
          created_at: "2026-12-30T21:00:00Z",
        },
      };
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  try {
    const valRes = await regApi.validatePublicAccessCode({
      access_code: "  ACADEMIXHIVE-375821ABCD  ",
    });
    assert.equal(valRes.valid, true);

    await regApi.sendApplicantVerificationCode({
      applicant_email: "  Principal@School.EDU ",
      access_code: "ACADEMIXHIVE-375821ABCD",
    });

    const emailRes = await regApi.verifyApplicantEmail({
      applicant_email: " Principal@School.EDU ",
      access_code: "ACADEMIXHIVE-375821ABCD",
      verification_code: " 123456 ",
    });
    assert.equal(emailRes.verification_token, "signed-token-123");

    const submitRes = await regApi.submitSchoolApplication({
      school_name: "Sunrise Academy",
      school_email: "info@sunrise.edu",
      school_phone: "+2348012345678",
      school_address: "10 Sunrise Ave",
      applicant_name: "Ada Obi",
      applicant_email: "principal@school.edu",
      applicant_phone: "+2348098765432",
      verification_token: "signed-token-123",
      access_code: "ACADEMIXHIVE-375821ABCD",
    });
    assert.equal(submitRes.status, "PENDING");
  } finally {
    apiClient.post = originalPost;
  }

  assert.equal(calls.length, 4);
  assert.equal(calls[0].url, "/api/school-registrations/validate-access-code");
  assert.deepEqual(calls[0].payload, {
    access_code: "ACADEMIXHIVE-375821ABCD",
  });

  assert.equal(calls[1].url, "/api/school-registrations/send-verification-code");
  assert.deepEqual(calls[1].payload, {
    applicant_email: "principal@school.edu",
    access_code: "ACADEMIXHIVE-375821ABCD",
  });

  assert.equal(calls[2].url, "/api/school-registrations/verify-email");
  assert.deepEqual(calls[2].payload, {
    applicant_email: "principal@school.edu",
    access_code: "ACADEMIXHIVE-375821ABCD",
    verification_code: "123456",
  });

  assert.equal(calls[3].url, "/api/school-registrations/apply");
  assert.equal(calls[3].payload.verification_token, "signed-token-123");
  assert.equal(calls[3].payload.access_code, "ACADEMIXHIVE-375821ABCD");
  assert.equal("verification_code" in calls[3].payload, false);
});

test("progressive registration stage derivation enforces ordering, change invalidation, and expiry", async () => {
  const { flow } = await loadModules();
  const baseNow = 1_700_000_000_000;

  // Initial state: Stage 1 active, Stages 2 & 3 locked
  const initial = flow.deriveStageProgress({
    accessCodeInput: "",
    verifiedAccessCode: null,
    applicantEmailInput: "",
    emailVerification: null,
    nowMs: baseNow,
  });
  assert.equal(initial.activeStage, 1);
  assert.equal(initial.isStage1Complete, false);
  assert.equal(initial.isStage2Complete, false);
  assert.deepEqual(
    initial.stages.map((s) => s.status),
    ["active", "locked", "locked"]
  );

  // Stage 1 verified (case-insensitive trim match): Stage 2 active, Stage 3 locked
  const afterStage1 = flow.deriveStageProgress({
    accessCodeInput: "  academixhive-375821abcd ",
    verifiedAccessCode: {
      code: "ACADEMIXHIVE-375821ABCD",
      status: "ACTIVE",
      expiresAt: null,
    },
    applicantEmailInput: "",
    emailVerification: null,
    nowMs: baseNow,
  });
  assert.equal(afterStage1.activeStage, 2);
  assert.equal(afterStage1.isStage1Complete, true);
  assert.equal(afterStage1.isStage2Complete, false);
  assert.deepEqual(
    afterStage1.stages.map((s) => s.status),
    ["completed", "active", "locked"]
  );

  // Stage 2 verified: Stage 3 unlocked and active
  const validEmailVerif = {
    applicantEmail: "principal@school.edu",
    accessCode: "ACADEMIXHIVE-375821ABCD",
    verificationToken: "tok-abc",
    expiresAtMs: baseNow + 1_800_000,
  };
  const afterStage2 = flow.deriveStageProgress({
    accessCodeInput: "ACADEMIXHIVE-375821ABCD",
    verifiedAccessCode: { code: "ACADEMIXHIVE-375821ABCD", status: "ACTIVE" },
    applicantEmailInput: " Principal@School.edu ",
    emailVerification: validEmailVerif,
    nowMs: baseNow + 10_000,
  });
  assert.equal(afterStage2.activeStage, 3);
  assert.equal(afterStage2.isStage1Complete, true);
  assert.equal(afterStage2.isStage2Complete, true);
  assert.deepEqual(
    afterStage2.stages.map((s) => s.status),
    ["completed", "completed", "active"]
  );

  // Changing access code invalidates BOTH Stage 1 & downstream Stage 2/3
  const changedCode = flow.deriveStageProgress({
    accessCodeInput: "ACADEMIXHIVE-000000ZZZZ",
    verifiedAccessCode: { code: "ACADEMIXHIVE-375821ABCD", status: "ACTIVE" },
    applicantEmailInput: "principal@school.edu",
    emailVerification: validEmailVerif,
    nowMs: baseNow + 10_000,
  });
  assert.equal(changedCode.activeStage, 1);
  assert.equal(changedCode.isStage1Complete, false);
  assert.equal(changedCode.isStage2Complete, false);

  // Changing principal email keeps Stage 1 complete but invalidates Stage 2 & locks Stage 3
  const changedEmail = flow.deriveStageProgress({
    accessCodeInput: "ACADEMIXHIVE-375821ABCD",
    verifiedAccessCode: { code: "ACADEMIXHIVE-375821ABCD", status: "ACTIVE" },
    applicantEmailInput: "other@school.edu",
    emailVerification: validEmailVerif,
    nowMs: baseNow + 10_000,
  });
  assert.equal(changedEmail.activeStage, 2);
  assert.equal(changedEmail.isStage1Complete, true);
  assert.equal(changedEmail.isStage2Complete, false);

  // Expired verification token locks Stage 3 and flags isEmailExpired
  const expiredToken = flow.deriveStageProgress({
    accessCodeInput: "ACADEMIXHIVE-375821ABCD",
    verifiedAccessCode: { code: "ACADEMIXHIVE-375821ABCD", status: "ACTIVE" },
    applicantEmailInput: "principal@school.edu",
    emailVerification: validEmailVerif,
    nowMs: baseNow + 1_800_001,
  });
  assert.equal(expiredToken.activeStage, 2);
  assert.equal(expiredToken.isStage1Complete, true);
  assert.equal(expiredToken.isStage2Complete, false);
  assert.equal(expiredToken.isEmailExpired, true);

  assert.equal(
    flow.isVerificationExpiryBackendError(
      "Email verification session has expired. Please verify your email again."
    ),
    true
  );
  assert.equal(
    flow.isAccessCodeInvalidBackendError("Invalid or ineligible access code."),
    true
  );
});

test("PublicSchoolApplication initial render hides stages 2 & 3, removes left branding panel, and renders stepper", async () => {
  const { PublicSchoolApplication } = await loadModules();

  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: ["/apply"] },
      React.createElement(PublicSchoolApplication)
    )
  );

  // Full-page redesigned registration experience (no split AuthShell aside panel)
  assert.match(html, /Register Your School on AcademixHive/);
  assert.match(html, /Registration progress/);
  assert.match(html, /School Access Code Verification/);
  assert.match(html, /Verify Access Code/);
  assert.doesNotMatch(html, /Bring Your School Operations Onto AcademixHive/);

  // Downstream stages are strictly hidden initially
  assert.doesNotMatch(html, /Principal Email Verification/);
  assert.doesNotMatch(html, /Send Verification Code/);
  assert.doesNotMatch(html, /School Registration Details/);
  assert.doesNotMatch(html, /Submit School Application/);
});

test("PublicSchoolApplication CSS uses existing brand tokens and includes responsive breakpoints", () => {
  const pageCss = fs.readFileSync(
    path.resolve(
      "src/components/PublicSchoolApplication/PublicSchoolApplication.module.css"
    ),
    "utf-8"
  );
  const formCss = fs.readFileSync(
    path.resolve(
      "src/components/PublicSchoolApplication/ApplicationForm.module.css"
    ),
    "utf-8"
  );

  assert.match(pageCss, /var\(--background\)/);
  assert.match(pageCss, /var\(--surface\)/);
  assert.match(formCss, /var\(--primary\)/);
  assert.match(formCss, /var\(--supporting\)/);
  assert.match(formCss, /@media \(max-width: 820px\)/);
  assert.match(formCss, /@media \(max-width: 640px\)/);
  assert.doesNotMatch(pageCss + formCss, /#[0-9a-fA-F]{3,6}/);
});
