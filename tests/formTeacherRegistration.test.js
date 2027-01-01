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
    authSliceMod,
    navConfigMod,
    myClassesPageMod,
    myClassesOverviewMod,
    classDetailsPageMod,
    classDetailsCompMod,
    ftRegisterPageMod,
    registerStudentPageMod,
    studentProfilePageMod,
    studentFormMod,
    confirmationMod,
    teacherFormCardMod,
    myTeachingAssignMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/studentsApi.js"),
    viteServer.ssrLoadModule("/src/app/store.js"),
    viteServer.ssrLoadModule("/src/features/auth/authSlice.js"),
    viteServer.ssrLoadModule(
      "/src/components/dashboardLayoutComponents/navigationConfig.js"
    ),
    viteServer.ssrLoadModule("/src/pages/MyClassesPage.jsx"),
    viteServer.ssrLoadModule("/src/components/MyClasses/MyClassesOverview.jsx"),
    viteServer.ssrLoadModule("/src/pages/FormTeacherClassDetailsPage.jsx"),
    viteServer.ssrLoadModule(
      "/src/components/MyClasses/FormTeacherClassDetails.jsx"
    ),
    viteServer.ssrLoadModule("/src/pages/FormTeacherRegisterStudentPage.jsx"),
    viteServer.ssrLoadModule("/src/pages/RegisterStudentPage.jsx"),
    viteServer.ssrLoadModule("/src/pages/StudentProfilePage.jsx"),
    viteServer.ssrLoadModule(
      "/src/components/StudentManagement/StudentForm.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/StudentManagement/StudentRegistrationConfirmation.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/TeacherOverview/TeacherFormClassesCard.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/TeacherAssignments/MyTeachingAssignments.jsx"
    ),
  ]);

  return {
    apiClient: apiClientMod.default,
    setAccessToken: apiClientMod.setAccessToken,
    clearAccessToken: apiClientMod.clearAccessToken,
    studentsApi: studentsApiMod,
    store: storeMod.default,
    authSlice: authSliceMod,
    navConfig: navConfigMod,
    myClassesLoader: myClassesPageMod.loader,
    MyClassesOverview: myClassesOverviewMod.default,
    classDetailsLoader: classDetailsPageMod.loader,
    FormTeacherClassDetails: classDetailsCompMod.default,
    ftRegisterLoader: ftRegisterPageMod.loader,
    registerStudentLoader: registerStudentPageMod.loader,
    studentProfileLoader: studentProfilePageMod.loader,
    StudentForm: studentFormMod.default,
    StudentRegistrationConfirmation: confirmationMod.default,
    TeacherFormClassesCard: teacherFormCardMod.default,
    MyTeachingAssignments: myTeachingAssignMod.default,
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

function setStoreUser(
  { authSlice, store, setAccessToken, clearAccessToken },
  user,
  activeSchool = null
) {
  clearAccessToken();
  store.dispatch(authSlice.clearAuthState());
  if (user) {
    setAccessToken("test-token");
    store.dispatch(
      authSlice.loginFulfilled({ accessToken: "test-token", user })
    );
  }
  if (activeSchool) {
    store.dispatch(authSlice.setActiveSchool(activeSchool));
  }
}

const SAMPLE_FORM_ASSIGNMENT_A = {
  assignment_id: 12,
  school_class_id: 31,
  class_name: "JS 1 Gold",
  class_level: "JS 1",
  arm: "Gold",
  academic_term_id: 21,
  term_name: "First Term",
  academic_session_id: 11,
  session_name: "2026/2027",
  is_active: true,
};

const SAMPLE_FORM_ASSIGNMENT_B = {
  assignment_id: 15,
  school_class_id: 32,
  class_name: "JS 2 Silver",
  class_level: "JS 2",
  arm: "Silver",
  academic_term_id: 22,
  term_name: "Second Term",
  academic_session_id: 11,
  session_name: "2026/2027",
  is_active: true,
};

const SAMPLE_INACTIVE_ASSIGNMENT = {
  assignment_id: 99,
  school_class_id: 99,
  class_name: "Old Class",
  class_level: "SS 1",
  arm: "Red",
  academic_term_id: 10,
  term_name: "Third Term",
  academic_session_id: 9,
  session_name: "2025/2026",
  is_active: false,
};

const SAMPLE_SUBJECT_ASSIGNMENT = {
  assignment_id: 201,
  class_subject_offering_id: 501,
  school_class_id: 44,
  class_name: "SS 2 Science",
  subject_name: "Physics",
  academic_term_id: 21,
  term_name: "First Term",
  academic_session_id: 11,
  session_name: "2026/2027",
  is_active: true,
};

test("MY CLASSES: loads single/multiple active assignments, excludes inactive & subject assignments, and renders school context", async () => {
  const {
    apiClient,
    setAccessToken,
    clearAccessToken,
    store,
    authSlice,
    myClassesLoader,
    MyClassesOverview,
  } = await loadModules();

  const teacherUser = {
    id: 40,
    school_id: 5,
    school: { id: 5, name: "Beacon Academy", is_active: true },
    roles: ["TEACHER"],
    permissions: ["view_students", "enter_scores"],
  };

  setStoreUser(
    { authSlice, store, setAccessToken, clearAccessToken },
    teacherUser
  );

  const calls = [];
  const originalGet = apiClient.get;
  apiClient.get = async (url) => {
    calls.push(url);
    if (url === "/api/academic/teachers/me/assignments") {
      return {
        data: {
          teacher: { id: 40, full_name: "Mrs. Joy Ada" },
          form_teacher_assignments: [
            SAMPLE_FORM_ASSIGNMENT_A,
            SAMPLE_FORM_ASSIGNMENT_B,
            SAMPLE_INACTIVE_ASSIGNMENT,
          ],
          subject_teacher_assignments: [SAMPLE_SUBJECT_ASSIGNMENT],
        },
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  let res;
  try {
    res = await myClassesLoader({
      request: new Request("http://localhost/dashboard/my-classes"),
    });
  } finally {
    apiClient.get = originalGet;
    clearAccessToken();
    store.dispatch(authSlice.clearAuthState());
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0], "/api/academic/teachers/me/assignments");
  assert.equal(res.isTeacher, true);
  assert.equal(res.formAssignments.length, 2);
  assert.ok(res.formAssignments.every((a) => a.is_active !== false));

  const multipleHtml = renderWithStoreAndRouter(
    React.createElement(MyClassesOverview, {
      isTeacher: true,
      user: teacherUser,
      school: teacherUser.school,
      formAssignments: res.formAssignments,
    }),
    store
  );
  assert.match(multipleHtml, /Beacon Academy/);
  assert.match(multipleHtml, /2 Active Form Classes/);
  assert.match(multipleHtml, /JS 1 Gold/);
  assert.match(multipleHtml, /JS 2 Silver/);
  assert.match(multipleHtml, /\/dashboard\/my-classes\/12/);
  assert.match(multipleHtml, /\/dashboard\/my-classes\/15/);
  assert.doesNotMatch(multipleHtml, /Old Class/);
  assert.doesNotMatch(multipleHtml, /SS 2 Science/);

  // Single assignment state
  const singleHtml = renderWithStoreAndRouter(
    React.createElement(MyClassesOverview, {
      isTeacher: true,
      user: teacherUser,
      school: teacherUser.school,
      formAssignments: [SAMPLE_FORM_ASSIGNMENT_A],
    }),
    store
  );
  assert.match(singleHtml, /1 Active Form Class</);
  assert.match(singleHtml, /\/dashboard\/my-classes\/12/);

  // Empty / Subject-only teacher shows non-privileged empty state without registration links
  const emptyHtml = renderWithStoreAndRouter(
    React.createElement(MyClassesOverview, {
      isTeacher: true,
      user: teacherUser,
      school: teacherUser.school,
      formAssignments: [],
    }),
    store
  );
  assert.match(emptyHtml, /No active Form Teacher class assignments/);
  assert.match(emptyHtml, /Subject teacher assignments alone do not grant/);
  assert.doesNotMatch(emptyHtml, /Register Student/);
  assert.doesNotMatch(emptyHtml, /\/dashboard\/students\/new/);
});

test("CLASS DETAILS: resolves valid assignment, passes exact parameters to listStudents, rejects invalid/other-teacher assignments, and handles search & empty roster", async () => {
  const {
    apiClient,
    setAccessToken,
    clearAccessToken,
    store,
    authSlice,
    classDetailsLoader,
    FormTeacherClassDetails,
  } = await loadModules();

  const teacherUser = {
    id: 40,
    school_id: 5,
    school: { id: 5, name: "Beacon Academy", is_active: true },
    roles: ["TEACHER"],
    permissions: ["view_students"],
  };
  setStoreUser(
    { authSlice, store, setAccessToken, clearAccessToken },
    teacherUser
  );

  const calls = [];
  const originalGet = apiClient.get;
  apiClient.get = async (url, config = {}) => {
    calls.push({ url, params: config.params || {} });
    if (url === "/api/academic/teachers/me/assignments") {
      return {
        data: {
          teacher: { id: 40, full_name: "Mrs. Joy Ada" },
          form_teacher_assignments: [SAMPLE_FORM_ASSIGNMENT_A],
          subject_teacher_assignments: [],
        },
      };
    }
    if (url === "/api/academic/students") {
      return {
        data: [
          {
            id: 701,
            registration_number: "BA/001",
            surname: "Okafor",
            first_name: "Chinedu",
            gender: "Male",
            date_of_birth: "2012-04-12",
            is_active: true,
          },
          {
            id: 702,
            registration_number: "BA/002",
            surname: "Bello",
            first_name: "Amina",
            gender: "Female",
            date_of_birth: "2012-07-19",
            is_active: true,
          },
        ],
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  let validRes;
  let invalidIdRes;
  let otherTeacherAssignmentRes;
  try {
    validRes = await classDetailsLoader({
      request: new Request("http://localhost/dashboard/my-classes/12"),
      params: { assignmentId: "12" },
    });
    invalidIdRes = await classDetailsLoader({
      request: new Request("http://localhost/dashboard/my-classes/abc"),
      params: { assignmentId: "abc" },
    });
    otherTeacherAssignmentRes = await classDetailsLoader({
      request: new Request("http://localhost/dashboard/my-classes/888"),
      params: { assignmentId: "888" },
    });
  } finally {
    apiClient.get = originalGet;
    clearAccessToken();
    store.dispatch(authSlice.clearAuthState());
  }

  // Exact params passed only for valid resolved assignment (never for invalid/other teacher IDs)
  const studentCalls = calls.filter((c) => c.url === "/api/academic/students");
  assert.equal(studentCalls.length, 1);
  assert.deepEqual(studentCalls[0].params, {
    academic_session_id: 11,
    academic_term_id: 21,
    school_class_id: 31,
    is_active: "true",
  });

  assert.equal(validRes.assignment.assignment_id, 12);
  assert.equal(validRes.students.length, 2);
  assert.equal(validRes.assignmentError, "");

  assert.equal(invalidIdRes.assignment, null);
  assert.match(invalidIdRes.assignmentError, /not found|no longer active/i);
  assert.equal(otherTeacherAssignmentRes.assignment, null);
  assert.match(
    otherTeacherAssignmentRes.assignmentError,
    /not found|no longer active/i
  );

  // Roster rendering shows class context, count, student rows, contextual profile links, Register link, and no status toggles
  const detailsHtml = renderWithStoreAndRouter(
    React.createElement(FormTeacherClassDetails, {
      isTeacher: true,
      user: teacherUser,
      school: teacherUser.school,
      assignment: validRes.assignment,
      students: validRes.students,
      canViewStudentProfile: true,
      onRetry: () => {},
    }),
    store
  );
  assert.match(detailsHtml, /JS 1 Gold/);
  assert.match(detailsHtml, /Beacon Academy/);
  assert.match(detailsHtml, /2026\/2027/);
  assert.match(detailsHtml, /First Term/);
  assert.match(detailsHtml, /Showing 1–2 of 2 matching students/);
  assert.match(detailsHtml, /BA\/001/);
  assert.match(detailsHtml, /Okafor Chinedu/);
  assert.match(detailsHtml, /\/dashboard\/students\/701\?assignmentId=12/);
  assert.match(detailsHtml, /\/dashboard\/my-classes\/12\/register/);
  assert.doesNotMatch(detailsHtml, /Deactivate/);

  // Client-side pagination renders Next / numbered controls when > 10 students
  const manyStudents = Array.from({ length: 13 }, (_, idx) => ({
    id: 800 + idx,
    registration_number: `BA/${String(idx + 1).padStart(3, "0")}`,
    surname: `Student`,
    first_name: `Number${idx + 1}`,
    gender: "Male",
    date_of_birth: "2012-01-01",
    is_active: true,
  }));
  const paginatedHtml = renderWithStoreAndRouter(
    React.createElement(FormTeacherClassDetails, {
      isTeacher: true,
      user: teacherUser,
      school: teacherUser.school,
      assignment: validRes.assignment,
      students: manyStudents,
      canViewStudentProfile: true,
    }),
    store
  );
  assert.match(paginatedHtml, /Showing 1–10 of 13 matching students/);
  assert.match(paginatedHtml, /aria-current="page"[^>]*>1<\/button>/);
  assert.match(paginatedHtml, />2<\/button>/);
  assert.match(paginatedHtml, />Next<\/button>/);

  // Empty roster links to class-scoped register route
  const emptyRosterHtml = renderWithStoreAndRouter(
    React.createElement(FormTeacherClassDetails, {
      isTeacher: true,
      user: teacherUser,
      school: teacherUser.school,
      assignment: validRes.assignment,
      students: [],
      canViewStudentProfile: true,
    }),
    store
  );
  assert.match(emptyRosterHtml, /No students found/);
  assert.match(emptyRosterHtml, /href="\/dashboard\/my-classes\/12\/register"/);
});

test("CONTEXT-LOCKED REGISTRATION: renders fixed session/term/class without dropdowns, validates invalid URLs, and integrates confirmation with Back to Class Details", async () => {
  const {
    apiClient,
    setAccessToken,
    clearAccessToken,
    store,
    authSlice,
    ftRegisterLoader,
    StudentForm,
    StudentRegistrationConfirmation,
  } = await loadModules();

  const teacherUser = {
    id: 40,
    school_id: 5,
    school: { id: 5, name: "Beacon Academy", is_active: true },
    roles: ["TEACHER"],
    permissions: ["view_students"],
  };
  setStoreUser(
    { authSlice, store, setAccessToken, clearAccessToken },
    teacherUser
  );

  const originalGet = apiClient.get;
  apiClient.get = async (url) => {
    if (url === "/api/academic/teachers/me/assignments") {
      return {
        data: {
          teacher: { id: 40, full_name: "Mrs. Joy Ada" },
          form_teacher_assignments: [SAMPLE_FORM_ASSIGNMENT_A],
          subject_teacher_assignments: [],
        },
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  let okRes;
  let badUrlRes;
  try {
    okRes = await ftRegisterLoader({
      request: new Request("http://localhost/dashboard/my-classes/12/register"),
      params: { assignmentId: "12" },
    });
    badUrlRes = await ftRegisterLoader({
      request: new Request("http://localhost/dashboard/my-classes/999/register"),
      params: { assignmentId: "999" },
    });
  } finally {
    apiClient.get = originalGet;
    clearAccessToken();
    store.dispatch(authSlice.clearAuthState());
  }

  assert.equal(okRes.assignment.assignment_id, 12);
  assert.equal(okRes.assignmentError, "");
  assert.equal(badUrlRes.assignment, null);
  assert.match(badUrlRes.assignmentError, /not found|no longer active/i);

  // StudentForm with lockedPlacement omits editable session/term/class <select>s completely
  const lockedFormHtml = renderWithStoreAndRouter(
    React.createElement(StudentForm, {
      mode: "create",
      lockedPlacement: {
        academicSessionId: 11,
        academicTermId: 21,
        schoolClassId: 31,
        sessionLabel: "2026/2027",
        termLabel: "First Term",
        classLabel: "JS 1 Gold",
      },
      onSubmit: () => {},
      onCancel: () => {},
    }),
    store
  );
  assert.match(lockedFormHtml, /Fixed by Assignment/);
  assert.match(lockedFormHtml, /2026\/2027/);
  assert.match(lockedFormHtml, /First Term/);
  assert.match(lockedFormHtml, /JS 1 Gold/);
  assert.doesNotMatch(lockedFormHtml, /id="reg-session-select"/);
  assert.doesNotMatch(lockedFormHtml, /id="reg-term-select"/);
  assert.doesNotMatch(lockedFormHtml, /id="reg-class-select"/);

  // Success confirmation provides Back to Class Details, Register Another Student, gated View Student Details, and Dismiss
  const confHtml = renderWithStoreAndRouter(
    React.createElement(StudentRegistrationConfirmation, {
      student: {
        id: 705,
        registration_number: "BA/005",
        surname: "Danladi",
        first_name: "Sadiq",
        is_active: true,
      },
      placement: {
        sessionLabel: "2026/2027",
        termLabel: "First Term",
        classLabel: "JS 1 Gold",
      },
      canViewStudents: true,
      studentProfileUrl: "/dashboard/students/705?assignmentId=12",
      backToClassUrl: "/dashboard/my-classes/12",
      backToClassLabel: "Back to Class Details",
      onRegisterAnother: () => {},
      onDismiss: () => {},
    }),
    store
  );
  assert.match(confHtml, /Danladi Sadiq/);
  assert.match(confHtml, /BA\/005/);
  assert.match(confHtml, /Register Another Student/);
  assert.match(confHtml, /href="\/dashboard\/my-classes\/12"/);
  assert.match(confHtml, /Back to Class Details/);
  assert.match(
    confHtml,
    /href="\/dashboard\/students\/705\?assignmentId=12"/
  );
  assert.match(confHtml, /View Student Details/);
  assert.match(confHtml, /Dismiss/);

  // Page enforces locked assignment IDs on submit & triggers revalidation on 403
  const regPageSrc = fs.readFileSync(
    path.join(ROOT_DIR, "src", "pages", "FormTeacherRegisterStudentPage.jsx"),
    "utf8"
  );
  assert.match(
    regPageSrc,
    /academic_session_id:\s*assignment\.academic_session_id/
  );
  assert.match(regPageSrc, /academic_term_id:\s*assignment\.academic_term_id/);
  assert.match(regPageSrc, /school_class_id:\s*assignment\.school_class_id/);
  assert.match(
    regPageSrc,
    /if\s*\(normalized\.status\s*===\s*403\)\s*\{\s*revalidator\.revalidate\(\)/
  );
});

test("PROFILE, NAVIGATION & ISOLATION: enforces contextual student profile validation, redirects teachers off old /students/new, updates nav/cards, and keeps admin workflows untouched", async () => {
  const {
    apiClient,
    setAccessToken,
    clearAccessToken,
    store,
    authSlice,
    navConfig,
    registerStudentLoader,
    studentProfileLoader,
    TeacherFormClassesCard,
    MyTeachingAssignments,
  } = await loadModules();

  const teacherUser = {
    id: 40,
    school_id: 5,
    school: { id: 5, name: "Beacon Academy", is_active: true },
    roles: ["TEACHER"],
    permissions: ["view_students", "enter_scores"],
  };
  const principalUser = {
    id: 2,
    school_id: 5,
    school: { id: 5, name: "Beacon Academy", is_active: true },
    roles: ["PRINCIPAL"],
    permissions: ["view_students", "create_students", "manage_academic_sessions"],
  };
  const superAdmin = {
    id: 1,
    school_id: null,
    roles: ["SUPER_ADMIN"],
    permissions: ["view_students", "create_students"],
  };

  // Navigation: teachers see My Classes and never admin Student Management directory; admins see Student Management and never My Classes
  const teacherNavIds = navConfig
    .getVisibleNavItems(navConfig.DASHBOARD_NAV_ITEMS, teacherUser)
    .map((i) => i.id);
  assert.ok(teacherNavIds.includes("my-classes"));
  assert.ok(!teacherNavIds.includes("students"));

  const principalNavIds = navConfig
    .getVisibleNavItems(navConfig.DASHBOARD_NAV_ITEMS, principalUser)
    .map((i) => i.id);
  assert.ok(principalNavIds.includes("students"));
  assert.ok(!principalNavIds.includes("my-classes"));

  // Teacher opening legacy /dashboard/students/new is redirected cleanly to /dashboard/my-classes
  setStoreUser(
    { authSlice, store, setAccessToken, clearAccessToken },
    teacherUser
  );
  const teacherRedirectResp = await registerStudentLoader({
    request: new Request("http://localhost/dashboard/students/new"),
  });
  assert.equal(teacherRedirectResp.status, 302);
  assert.equal(
    teacherRedirectResp.headers.get("Location"),
    "/dashboard/my-classes"
  );

  // StudentProfilePage loader validates ?assignmentId context for Form Teachers
  const originalGet = apiClient.get;
  apiClient.get = async (url) => {
    if (url === "/api/academic/teachers/me/assignments") {
      return {
        data: {
          teacher: { id: 40, full_name: "Mrs. Joy Ada" },
          form_teacher_assignments: [SAMPLE_FORM_ASSIGNMENT_A],
          subject_teacher_assignments: [],
        },
      };
    }
    if (url === "/api/academic/students/701") {
      return {
        data: {
          id: 701,
          registration_number: "BA/001",
          surname: "Okafor",
          first_name: "Chinedu",
          is_active: true,
        },
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  let profileValidContext;
  let profileTamperedContext;
  try {
    profileValidContext = await studentProfileLoader({
      request: new Request(
        "http://localhost/dashboard/students/701?assignmentId=12"
      ),
      params: { id: "701" },
    });
    profileTamperedContext = await studentProfileLoader({
      request: new Request(
        "http://localhost/dashboard/students/701?assignmentId=999"
      ),
      params: { id: "701" },
    });
  } finally {
    apiClient.get = originalGet;
    clearAccessToken();
    store.dispatch(authSlice.clearAuthState());
  }

  assert.equal(profileValidContext.originAssignment.assignment_id, 12);
  assert.equal(profileValidContext.student.id, 701);
  assert.equal(profileTamperedContext.errorStatus, 403);
  assert.equal(profileTamperedContext.student, null);

  // SUPER_ADMIN workflow on /dashboard/students/new remains untouched
  setStoreUser(
    { authSlice, store, setAccessToken, clearAccessToken },
    superAdmin,
    { id: 8, name: "Prime High" }
  );
  const adminCalls = [];
  apiClient.get = async (url, config = {}) => {
    adminCalls.push({ url, params: config.params || {} });
    if (url === "/api/academic/sessions") {
      return { data: [{ id: 15, name: "2026/2027", is_active: true }] };
    }
    if (url === "/api/academic/sessions/15/terms") {
      return {
        data: [{ id: 25, term_number: 1, name: "First Term", is_active: true }],
      };
    }
    if (url === "/api/academic/classes") {
      return { data: [{ id: 35, level: "SS 1", arm: "A" }] };
    }
    throw new Error(`Unexpected GET ${url}`);
  };
  let adminLoaderResult;
  try {
    adminLoaderResult = await registerStudentLoader({
      request: new Request("http://localhost/dashboard/students/new"),
    });
  } finally {
    apiClient.get = originalGet;
    clearAccessToken();
    store.dispatch(authSlice.clearAuthState());
  }
  assert.equal(adminLoaderResult.loadedSchoolId, 8);
  assert.ok(
    adminCalls.some(
      (c) => c.url === "/api/academic/sessions" && c.params.school_id === 8
    )
  );

  // TeacherFormClassesCard & MyTeachingAssignments link to /dashboard/my-classes/12
  const formCardHtml = renderWithStoreAndRouter(
    React.createElement(TeacherFormClassesCard, {
      formAssignments: [SAMPLE_FORM_ASSIGNMENT_A],
      formClassStats: [
        {
          assignment_id: 12,
          school_class_id: 31,
          class_name: "JS 1 Gold",
          academic_session_id: 11,
          academic_term_id: 21,
          studentCount: 10,
          studentsPreview: [],
        },
      ],
    }),
    store
  );
  assert.match(formCardHtml, /href="\/dashboard\/my-classes\/12"/);
  assert.match(formCardHtml, /href="\/dashboard\/my-classes\/12\/register"/);
  assert.doesNotMatch(formCardHtml, /href="\/dashboard\/students"/);

  const myAssignHtml = renderWithStoreAndRouter(
    React.createElement(MyTeachingAssignments, {
      isTeacher: true,
      teacher: { full_name: "Mrs. Joy Ada", email: "joy@school.edu" },
      formAssignments: [SAMPLE_FORM_ASSIGNMENT_A],
      subjectAssignments: [],
    }),
    store
  );
  assert.match(myAssignHtml, /href="\/dashboard\/my-classes\/12"/);
  assert.match(myAssignHtml, /Open Class →/);
});

test("App router wiring & MyClasses CSS token/responsive rules pass static inspection", () => {
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, "src", "App.jsx"), "utf8");
  assert.match(appSrc, /path:\s*"my-classes"/);
  assert.match(appSrc, /element:\s*<MyClassesPage \/>/);
  assert.match(appSrc, /element:\s*<FormTeacherClassDetailsPage \/>/);
  assert.match(appSrc, /element:\s*<FormTeacherRegisterStudentPage \/>/);

  for (const rel of [
    "src/components/MyClasses/MyClassesOverview.module.css",
    "src/components/MyClasses/FormTeacherClassDetails.module.css",
    "src/components/StudentManagement/StudentForm.module.css",
  ]) {
    const css = fs.readFileSync(path.join(ROOT_DIR, rel), "utf8");
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, `${rel} uses hex color`);
    assert.match(css, /@media\s*\(max-width:/, `${rel} needs mobile rule`);
  }
});
