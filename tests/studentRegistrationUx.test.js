import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

const ROOT_DIR = path.resolve(process.cwd());

let viteServer;

async function loadModules() {
  if (!viteServer) {
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: "custom",
      logLevel: "silent",
    });
  }

  const [
    apiClientMod,
    studentsApiMod,
    storeMod,
    confirmationMod,
    studentFormMod,
    studentProfileMod,
    studentProfilePageMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/studentsApi.js"),
    viteServer.ssrLoadModule("/src/app/store.js"),
    viteServer.ssrLoadModule(
      "/src/components/StudentManagement/StudentRegistrationConfirmation.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/StudentManagement/StudentForm.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/StudentManagement/StudentProfile.jsx"
    ),
    viteServer.ssrLoadModule("/src/pages/StudentProfilePage.jsx"),
  ]);

  return {
    apiClient: apiClientMod.default,
    studentsApi: studentsApiMod,
    store: storeMod.default,
    StudentRegistrationConfirmation: confirmationMod.default,
    StudentForm: studentFormMod.default,
    StudentProfile: studentProfileMod.default,
    studentProfileLoader: studentProfilePageMod.loader,
  };
}

test.after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function renderWithStoreAndRouter(element, store) {
  return renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(MemoryRouter, null, element)
    )
  );
}

test("POST /api/academic/students contract stays unchanged and RegisterStudentPage removes profile redirect", async () => {
  const { apiClient, studentsApi } = await loadModules();

  const calls = [];
  const originalPost = apiClient.post;
  apiClient.post = async (url, payload) => {
    calls.push({ url, payload });
    return {
      status: 201,
      data: {
        id: 88,
        school_id: 7,
        registration_number: payload.registration_number,
        surname: payload.surname,
        first_name: payload.first_name,
        other_name: payload.other_name || null,
        gender: payload.gender,
        date_of_birth: payload.date_of_birth,
        is_active: true,
        created_at: "2026-12-31T10:00:00Z",
      },
    };
  };

  try {
    const created = await studentsApi.registerStudent({
      school_id: 7,
      registration_number: " ADM/2026/001 ",
      surname: " Okafor ",
      first_name: " Chinedu ",
      other_name: "",
      gender: "Male",
      date_of_birth: "2012-05-14",
      academic_session_id: 11,
      academic_term_id: 21,
      school_class_id: 31,
    });
    assert.equal(created.id, 88);
    assert.equal(created.registration_number, "ADM/2026/001");
  } finally {
    apiClient.post = originalPost;
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/academic/students");
  assert.equal(calls[0].payload.other_name, undefined);

  const pageSrc = fs.readFileSync(
    path.join(ROOT_DIR, "src", "pages", "RegisterStudentPage.jsx"),
    "utf8"
  );
  assert.doesNotMatch(
    pageSrc,
    /navigate\(\s*`\/dashboard\/students\/\$\{created\.id\}`/,
    "Successful registration must no longer redirect to student detail page"
  );
  assert.match(pageSrc, /setConfirmationState\(/);
  assert.match(pageSrc, /setFormResetKey\(/);
  assert.match(pageSrc, /if\s*\(isSubmitting\)\s*\{\s*return;\s*\}/);
});

test("Confirmation card displays student details, placement labels, Register Another focus affordance, Dismiss, and View Student Details permission gating", async () => {
  const { store, studentsApi, StudentRegistrationConfirmation } =
    await loadModules();

  const placement = studentsApi.resolveStudentPlacementLabels({
    sessions: [{ id: 11, name: "2026/2027" }],
    terms: [{ id: 21, term_number: 1, name: "First Term" }],
    classes: [{ id: 31, level: "JS 1", arm: "Gold" }],
    academicSessionId: 11,
    academicTermId: 21,
    schoolClassId: 31,
  });
  assert.deepEqual(placement, {
    sessionLabel: "2026/2027",
    termLabel: "Term 1 — First Term",
    classLabel: "JS 1 Gold",
  });

  const registeredStudent = {
    id: 123,
    registration_number: "ADM/2026/042",
    surname: "Bello",
    first_name: "Zainab",
    other_name: "Amina",
    gender: "Female",
    date_of_birth: "2013-02-10",
    is_active: true,
  };

  // With canViewStudents = true -> shows View Student Details link
  const withViewHtml = renderWithStoreAndRouter(
    React.createElement(StudentRegistrationConfirmation, {
      student: registeredStudent,
      placement,
      canViewStudents: true,
      onRegisterAnother: () => {},
      onDismiss: () => {},
    }),
    store
  );
  assert.match(withViewHtml, /role="status"/);
  assert.match(withViewHtml, /aria-live="polite"/);
  assert.match(withViewHtml, /Bello Zainab Amina/);
  assert.match(withViewHtml, /ADM\/2026\/042/);
  assert.match(withViewHtml, /Active/);
  assert.match(withViewHtml, /2026\/2027/);
  assert.match(withViewHtml, /Term 1 — First Term/);
  assert.match(withViewHtml, /JS 1 Gold/);
  assert.match(withViewHtml, /Register Another Student/);
  assert.match(withViewHtml, /View Student Details/);
  assert.match(withViewHtml, /\/dashboard\/students\/123/);
  assert.match(withViewHtml, /Dismiss/);

  // With canViewStudents = false -> hides View Student Details link cleanly
  const withoutViewHtml = renderWithStoreAndRouter(
    React.createElement(StudentRegistrationConfirmation, {
      student: registeredStudent,
      placement,
      canViewStudents: false,
      onRegisterAnother: () => {},
      onDismiss: () => {},
    }),
    store
  );
  assert.match(withoutViewHtml, /Bello Zainab Amina/);
  assert.match(withoutViewHtml, /Register Another Student/);
  assert.match(withoutViewHtml, /Dismiss/);
  assert.doesNotMatch(withoutViewHtml, /View Student Details/);
  assert.doesNotMatch(withoutViewHtml, /\/dashboard\/students\/123/);

  // Subsequent registration replaces previous student confirmation cleanly
  const nextStudentHtml = renderWithStoreAndRouter(
    React.createElement(StudentRegistrationConfirmation, {
      student: {
        id: 124,
        registration_number: "ADM/2026/043",
        surname: "Adeyemi",
        first_name: "Tolu",
        is_active: true,
      },
      placement,
      canViewStudents: true,
      onRegisterAnother: () => {},
      onDismiss: () => {},
    }),
    store
  );
  assert.match(nextStudentHtml, /Adeyemi Tolu/);
  assert.match(nextStudentHtml, /ADM\/2026\/043/);
  assert.doesNotMatch(nextStudentHtml, /Bello Zainab Amina/);
});

test("StudentForm reset clears biodata while preserving Session/Term/Class placement, keeps failed inputs, disables on duplicate submit, and forwards registrationNumberInputRef", async () => {
  const { store, StudentForm } = await loadModules();

  const commonPlacementProps = {
    mode: "create",
    sessions: [{ id: 11, name: "2026/2027", is_active: true }],
    terms: [{ id: 21, term_number: 1, name: "First Term", is_active: true }],
    classes: [{ id: 31, level: "JS 1", arm: "Gold" }],
    selectedSessionId: "11",
    selectedTermId: "21",
    selectedClassId: "31",
    onSessionChange: () => {},
    onTermChange: () => {},
    onClassChange: () => {},
    onSubmit: () => {},
    onCancel: () => {},
  };

  // Freshly reset form (key incremented) has empty biodata & preserved placement options selected
  const resetFormHtml = renderWithStoreAndRouter(
    React.createElement(StudentForm, {
      key: 2,
      ...commonPlacementProps,
      registrationNumberInputRef: { current: null },
    }),
    store
  );
  assert.match(resetFormHtml, /id="reg-number-input"[^>]*value=""/);
  assert.match(resetFormHtml, /id="reg-surname-input"[^>]*value=""/);
  assert.match(resetFormHtml, /id="reg-first-name-input"[^>]*value=""/);
  assert.match(resetFormHtml, /id="reg-other-name-input"[^>]*value=""/);
  assert.match(resetFormHtml, /id="reg-dob-input"[^>]*value=""/);
  assert.match(
    resetFormHtml,
    /<option value="11" selected="">2026\/2027 \(Active\)<\/option>/
  );
  assert.match(
    resetFormHtml,
    /<option value="21" selected="">Term 1 — First Term \(Active\)<\/option>/
  );
  assert.match(
    resetFormHtml,
    /<option value="31" selected="">JS 1 Gold<\/option>/
  );

  // Failed registration renders apiError while keeping entered initialValues intact if provided
  const failedFormHtml = renderWithStoreAndRouter(
    React.createElement(StudentForm, {
      ...commonPlacementProps,
      initialValues: {
        registration_number: "ADM/DUP/001",
        surname: "Okafor",
        first_name: "Chinedu",
        gender: "Male",
        date_of_birth: "2012-05-14",
      },
      apiError: "Student with registration number 'ADM/DUP/001' already exists.",
    }),
    store
  );
  assert.match(
    failedFormHtml,
    /Student with registration number &#x27;ADM\/DUP\/001&#x27; already exists\./
  );
  assert.match(failedFormHtml, /value="ADM\/DUP\/001"/);
  assert.match(failedFormHtml, /value="Okafor"/);

  // Duplicate submission guard disables inputs and submit button during inflight submit
  const submittingHtml = renderWithStoreAndRouter(
    React.createElement(StudentForm, {
      ...commonPlacementProps,
      isSubmitting: true,
    }),
    store
  );
  assert.match(submittingHtml, /<button type="submit" disabled=""[^>]*aria-busy="true">.*Registering\.\.\./);
  assert.match(submittingHtml, /id="reg-number-input"[^>]*disabled=""/);

  // Focus ref wiring is present in StudentForm & RegisterStudentPage
  const studentFormSrc = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "src",
      "components",
      "StudentManagement",
      "StudentForm.jsx"
    ),
    "utf8"
  );
  assert.match(studentFormSrc, /registrationNumberInputRef/);
  assert.match(studentFormSrc, /ref=\{registrationNumberInputRef\}/);

  const registerPageSrc = fs.readFileSync(
    path.join(ROOT_DIR, "src", "pages", "RegisterStudentPage.jsx"),
    "utf8"
  );
  assert.match(registerPageSrc, /handleRegisterAnother/);
  assert.match(registerPageSrc, /focus\(\{\s*preventScroll:\s*true\s*\}\)/);
  assert.match(registerPageSrc, /handleDismissConfirmation/);
});

test("SUPER_ADMIN school switch clears prior registration confirmation and StudentProfile preserves existing workflow", async () => {
  const { store, studentsApi, StudentProfile } = await loadModules();

  const confirmation = {
    schoolId: 7,
    student: { id: 99, registration_number: "SCH7/001", surname: "Musa", first_name: "Ali" },
    placement: { sessionLabel: "2026/2027", termLabel: "First Term", classLabel: "JS 1 A" },
  };

  // Same school matches
  assert.equal(
    studentsApi.getVisibleRegistrationConfirmation({
      confirmationState: confirmation,
      loadedSchoolId: 7,
      targetSchoolId: 7,
    }),
    confirmation
  );

  // Target school switches to 8 or null -> cleared immediately
  assert.equal(
    studentsApi.getVisibleRegistrationConfirmation({
      confirmationState: confirmation,
      loadedSchoolId: 7,
      targetSchoolId: 8,
    }),
    null
  );
  assert.equal(
    studentsApi.getVisibleRegistrationConfirmation({
      confirmationState: confirmation,
      loadedSchoolId: 7,
      targetSchoolId: null,
    }),
    null
  );

  // Dismissing confirmation leaves form unaffected and returns null
  assert.equal(
    studentsApi.getVisibleRegistrationConfirmation({
      confirmationState: { schoolId: null, student: null, placement: null },
      loadedSchoolId: 7,
      targetSchoolId: 7,
    }),
    null
  );

  // Existing StudentProfile renders biodata + feedback + status actions intact
  const profileHtml = renderWithStoreAndRouter(
    React.createElement(StudentProfile, {
      authContext: {
        canViewStudents: true,
        canEditStudents: true,
        canManageStudentStatus: true,
      },
      student: {
        id: 123,
        registration_number: "ADM/2026/042",
        surname: "Bello",
        first_name: "Zainab",
        gender: "Female",
        date_of_birth: "2013-02-10",
        is_active: true,
        created_at: "2026-12-31T10:00:00Z",
      },
      feedback: {
        type: "success",
        title: "Student profile updated",
        message: "Updated biodata for Bello Zainab.",
      },
      onUpdateBiodata: () => {},
      onToggleStatus: () => {},
    }),
    store
  );
  assert.match(profileHtml, /Student profile updated/);
  assert.match(profileHtml, /Save Biodata Changes/);
  assert.match(profileHtml, /Deactivate Student/);
});

test("StudentRegistrationConfirmation CSS uses src/index.css tokens without raw hex colors and includes responsive media rule", () => {
  const cssPath = path.join(
    ROOT_DIR,
    "src",
    "components",
    "StudentManagement",
    "StudentRegistrationConfirmation.module.css"
  );
  const css = fs.readFileSync(cssPath, "utf8");
  assert.doesNotMatch(
    css,
    /#[0-9a-fA-F]{3,8}\b/,
    "Confirmation CSS must strictly use src/index.css tokens"
  );
  assert.match(css, /@media\s*\(max-width:\s*640px\)/);
});
