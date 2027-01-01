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
    dashboardApiMod,
    storeMod,
    superAdminPageMod,
    superAdminOverviewMod,
    principalOverviewMod,
    ictAdminOverviewMod,
    teacherOverviewMod,
    navConfigMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/dashboardApi.js"),
    viteServer.ssrLoadModule("/src/app/store.js"),
    viteServer.ssrLoadModule("/src/pages/SuperAdminOverviewPage.jsx"),
    viteServer.ssrLoadModule(
      "/src/components/SuperAdminOverview/SuperAdminOverview.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/PrincipalOverview/PrincipalOverview.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/IctAdminOverview/IctAdminOverview.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/TeacherOverview/TeacherOverview.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/dashboardLayoutComponents/navigationConfig.js"
    ),
  ]);

  return {
    apiClient: apiClientMod.default,
    dashboardApi: dashboardApiMod,
    store: storeMod.default,
    superAdminLoader: superAdminPageMod.loader,
    SuperAdminOverview: superAdminOverviewMod.default,
    PrincipalOverview: principalOverviewMod.default,
    IctAdminOverview: ictAdminOverviewMod.default,
    TeacherOverview: teacherOverviewMod.default,
    navConfig: navConfigMod,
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

test("Role precedence resolves SUPER_ADMIN > PRINCIPAL > ICT_ADMIN > TEACHER with object/string tolerance", async () => {
  const { dashboardApi } = await loadModules();

  assert.equal(
    dashboardApi.resolvePrimaryDashboardRole(
      { roles: ["TEACHER", "ICT_ADMIN", "PRINCIPAL", "SUPER_ADMIN"] },
      []
    ),
    "SUPER_ADMIN"
  );
  // Scoped SUPER_ADMIN with school_id cannot bypass platform rule; falls through to lower roles if present
  assert.equal(
    dashboardApi.resolvePrimaryDashboardRole(
      { school_id: 4, roles: ["SUPER_ADMIN", "PRINCIPAL"] },
      []
    ),
    "PRINCIPAL"
  );
  assert.equal(
    dashboardApi.resolvePrimaryDashboardRole(
      { roles: ["TEACHER", "ICT_ADMIN", "PRINCIPAL"] },
      []
    ),
    "PRINCIPAL"
  );
  assert.equal(
    dashboardApi.resolvePrimaryDashboardRole(
      { roles: ["TEACHER", "ICT_ADMIN"] },
      []
    ),
    "ICT_ADMIN"
  );
  assert.equal(
    dashboardApi.resolvePrimaryDashboardRole(
      { roles: [{ name: "teacher" }] },
      []
    ),
    "TEACHER"
  );
  assert.equal(
    dashboardApi.resolvePrimaryDashboardRole({ roles: ["GUEST"] }, []),
    null
  );
  assert.equal(dashboardApi.resolvePrimaryDashboardRole(null, []), null);
});

test("SUPER_ADMIN overview markup and navigation remain completely intact", async () => {
  const { store, SuperAdminOverview, navConfig } = await loadModules();

  const superAdmin = {
    id: 1,
    full_name: "Elechi Andrew",
    school_id: null,
    roles: ["SUPER_ADMIN"],
    permissions: [
      "print_scratch_cards",
      "view_broadsheets",
      "view_master_sheets",
      "manage_schools",
    ],
  };

  const navIds = navConfig
    .getVisibleNavItems(navConfig.DASHBOARD_NAV_ITEMS, superAdmin)
    .map((item) => item.id);
  assert.ok(navIds.includes("dashboard"));
  assert.ok(navIds.includes("schools"));
  assert.ok(navIds.includes("scratch-cards"));

  const html = renderWithStoreAndRouter(
    React.createElement(SuperAdminOverview, {
      user: superAdmin,
      schools: [{ id: 4, name: "Beacon Academy", code: "BA01", is_active: true }],
      schoolsAvailable: true,
      pendingApplicationsTotal: 3,
      isPendingAvailable: true,
      activeSchool: { id: 4, name: "Beacon Academy" },
      errorMessage: "",
      partialWarning: "",
      isLoading: false,
      isRefreshing: false,
    }),
    store
  );

  assert.match(html, /SUPER_ADMIN/);
  assert.match(html, /Beacon Academy/);
  assert.match(html, /pending school applications/i);
});

test("PRINCIPAL dashboard fetches school-scoped metrics, degrades safely on optional failures, and excludes Scratch Card admin", async () => {
  const { apiClient, dashboardApi, store, PrincipalOverview } =
    await loadModules();

  const calls = [];
  const originalGet = apiClient.get;
  apiClient.get = async (url, config = {}) => {
    calls.push({ url, params: config.params || {} });

    if (url === "/api/schools/7") {
      return {
        data: {
          id: 7,
          name: "Cedarcrest High",
          code: "CCH",
          is_active: true,
        },
      };
    }
    if (url === "/api/academic/sessions") {
      return {
        data: [
          {
            id: 11,
            name: "2026/2027",
            start_date: "2026-09-01",
            end_date: "2027-07-15",
            is_active: true,
          },
        ],
      };
    }
    if (url === "/api/academic/sessions/11/terms") {
      return {
        data: [
          {
            id: 21,
            academic_session_id: 11,
            name: "First Term",
            start_date: "2026-09-01",
            end_date: "2026-12-15",
            is_active: true,
          },
        ],
      };
    }
    if (url === "/api/academic/classes") {
      return {
        data: [
          { id: 31, name: "JSS 1 Gold" },
          { id: 32, name: "JSS 2 Silver" },
        ],
      };
    }
    if (url === "/api/academic/subjects") {
      return {
        data: [{ id: 41, name: "Mathematics", code: "MTH" }],
      };
    }
    if (url === "/api/academic/students") {
      return {
        data: [
          { id: 101, is_active: true },
          { id: 102, is_active: true },
          { id: 103, is_active: false },
        ],
      };
    }
    if (url === "/api/users") {
      return {
        data: [
          { id: 201, is_active: true, roles: ["TEACHER"] },
          { id: 202, is_active: false, roles: ["TEACHER"] },
          { id: 203, is_active: true, roles: ["ICT_ADMIN"] },
        ],
      };
    }
    if (url === "/api/academic/result-configuration") {
      return {
        data: {
          is_configured: true,
          ca_weight: 40,
          exam_weight: 60,
          total_weight: 100,
          grading_bands: [{ grade: "A", min_score: 70, max_score: 100 }],
        },
      };
    }
    if (url === "/api/academic/score-entry-suspensions") {
      return {
        data: [
          {
            id: 901,
            scope: "CLASS_TERM",
            class_name: "JSS 1 Gold",
            is_active: true,
            reason: "Term closing audit",
          },
        ],
      };
    }
    if (url === "/api/results/runs") {
      return {
        data: [
          {
            id: 501,
            computation_version: 2,
            academic_session_id: 11,
            academic_term_id: 21,
            school_class_id: 31,
            class_name: "JSS 1 Gold",
            term_name: "First Term",
            is_active: true,
            status: "PUBLISHED",
            student_count: 28,
            computed_at: "2026-12-10T10:00:00Z",
            is_locked: false,
          },
        ],
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  const principalUser = {
    id: 12,
    full_name: "Mrs. Ada Okonkwo",
    school_id: 7,
    school: { id: 7, name: "Cedarcrest High", is_active: true },
    roles: ["PRINCIPAL"],
  };
  const principalPerms = [
    "manage_school",
    "view_students",
    "view_users",
    "manage_users",
    "manage_academic_sessions",
    "manage_classes",
    "manage_subjects",
    "view_results",
    "manage_result_settings",
    "manage_score_entry_suspension",
    "view_broadsheets",
    "view_master_sheets",
  ];

  let data;
  try {
    data = await dashboardApi.fetchPrincipalDashboardData({
      user: principalUser,
      permissions: principalPerms,
    });
  } finally {
    apiClient.get = originalGet;
  }

  assert.equal(data.errorMessage, "");
  assert.equal(data.studentSummary.activeCount, 2);
  assert.equal(data.studentSummary.inactiveCount, 1);
  assert.equal(data.staffSummary.activeTeachersCount, 1);
  assert.equal(data.staffSummary.ictAdminCount, 1);
  assert.equal(data.classes.length, 2);
  assert.equal(data.subjects.length, 1);
  assert.equal(data.resultConfig.ca_weight, 40);
  assert.equal(data.activeSuspensions.length, 1);
  assert.equal(data.runsSummary.publishedCount, 1);

  assert.ok(
    calls.every((c) => !c.url.includes("scratch-cards")),
    "PRINCIPAL must never query scratch-cards admin endpoints"
  );
  assert.ok(calls.some((c) => c.url === "/api/schools/7"));

  const html = renderWithStoreAndRouter(
    React.createElement(PrincipalOverview, {
      user: principalUser,
      permissions: principalPerms,
      dashboardData: data,
    }),
    store
  );

  assert.match(html, /PRINCIPAL/);
  assert.match(html, /Cedarcrest High/);
  assert.match(html, /CA 40% \/ Exam 60%/);
  assert.match(html, /JSS 1 Gold/);
  assert.match(html, /1 Active Suspension/);
  assert.doesNotMatch(html, /\/dashboard\/scratch-cards/);
  assert.doesNotMatch(html, /Generate Scratch Cards/i);
});

test("ICT_ADMIN dashboard builds setup checklist and scopes user management to Teacher accounts only", async () => {
  const { apiClient, dashboardApi, store, IctAdminOverview } =
    await loadModules();

  const originalGet = apiClient.get;
  apiClient.get = async (url) => {
    if (url === "/api/schools/9") {
      return {
        data: { id: 9, name: "Horizon College", is_active: true },
      };
    }
    if (url === "/api/academic/sessions") {
      return {
        data: [{ id: 1, name: "2026/2027", is_active: true }],
      };
    }
    if (url === "/api/academic/sessions/1/terms") {
      return {
        data: [
          {
            id: 2,
            academic_session_id: 1,
            name: "Second Term",
            is_active: true,
          },
        ],
      };
    }
    if (url === "/api/academic/classes") {
      return { data: [{ id: 5, name: "SSS 1" }] };
    }
    if (url === "/api/academic/subjects") {
      return { data: [{ id: 6, name: "Physics" }] };
    }
    if (url === "/api/academic/students") {
      return { data: [{ id: 81, is_active: true }] };
    }
    if (url === "/api/users") {
      return {
        data: [{ id: 91, is_active: true, roles: ["TEACHER"] }],
      };
    }
    if (url === "/api/academic/result-configuration") {
      return {
        data: {
          is_configured: false,
          ca_weight: 30,
          exam_weight: 70,
          grading_bands: [],
        },
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  const ictUser = {
    id: 22,
    full_name: "Chinedu Okafor",
    school_id: 9,
    school: { id: 9, name: "Horizon College", is_active: true },
    roles: ["ICT_ADMIN"],
  };
  const ictPerms = [
    "view_students",
    "create_students",
    "view_users",
    "create_users",
    "assign_form_teachers",
    "assign_subject_teachers",
    "manage_academic_sessions",
    "manage_classes",
    "manage_subjects",
    "manage_result_settings",
  ];

  let data;
  try {
    data = await dashboardApi.fetchIctAdminDashboardData({
      user: ictUser,
      permissions: ictPerms,
    });
  } finally {
    apiClient.get = originalGet;
  }

  const termItem = data.checklist.find((item) => item.key === "active_term");
  const resultItem = data.checklist.find(
    (item) => item.key === "result_config"
  );
  assert.equal(termItem.ready, true);
  assert.equal(resultItem.ready, false);

  const html = renderWithStoreAndRouter(
    React.createElement(IctAdminOverview, {
      user: ictUser,
      permissions: ictPerms,
      dashboardData: data,
    }),
    store
  );

  assert.match(html, /ICT ADMIN/);
  assert.match(html, /Horizon College/);
  assert.match(html, /School Setup Checklist/);
  assert.match(html, /Teacher role only/i);
  assert.match(html, /\/dashboard\/staff\/new/);
  assert.match(html, /\/dashboard\/teacher-assignments/);
  assert.doesNotMatch(html, /\/dashboard\/scratch-cards/);
  assert.doesNotMatch(html, /Create Principal/i);
});

test("TEACHER dashboard NEVER queries /api/results/runs or /api/academic/students for subject-only teachers", async () => {
  const { apiClient, dashboardApi, store, TeacherOverview } =
    await loadModules();

  const calls = [];
  const originalGet = apiClient.get;
  apiClient.get = async (url, config = {}) => {
    calls.push({ url, params: config.params || {} });
    if (url === "/api/academic/teachers/me/assignments") {
      return {
        data: {
          teacher: { id: 44, full_name: "Mr. Tunde Bello" },
          form_teacher_assignments: [],
          subject_teacher_assignments: [
            {
              assignment_id: 301,
              class_subject_offering_id: 801,
              subject_name: "Chemistry",
              subject_code: "CHM",
              school_class_id: 14,
              class_name: "SSS 2 Science",
              academic_session_id: 3,
              session_name: "2026/2027",
              academic_term_id: 7,
              term_name: "First Term",
            },
          ],
        },
      };
    }
    throw new Error(
      `Forbidden or unexpected endpoint for subject-only teacher: ${url}`
    );
  };

  const teacherUser = {
    id: 44,
    full_name: "Mr. Tunde Bello",
    school_id: 9,
    school: { id: 9, name: "Horizon College" },
    roles: ["TEACHER"],
  };
  const teacherPerms = ["view_score_sheets", "enter_scores"];

  let data;
  try {
    data = await dashboardApi.fetchTeacherDashboardData({ user: teacherUser });
  } finally {
    apiClient.get = originalGet;
  }

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/academic/teachers/me/assignments");
  assert.ok(!calls.some((c) => c.url.includes("/api/results/runs")));
  assert.ok(!calls.some((c) => c.url.includes("/api/academic/students")));
  assert.equal(data.formAssignments.length, 0);
  assert.equal(data.subjectAssignments.length, 1);

  const html = renderWithStoreAndRouter(
    React.createElement(TeacherOverview, {
      user: teacherUser,
      permissions: teacherPerms,
      dashboardData: data,
    }),
    store
  );

  assert.match(html, /TEACHER/);
  assert.match(html, /Chemistry/);
  assert.match(html, /SSS 2 Science/);
  assert.match(html, /No active form class assignments/);
  assert.match(
    html,
    /\/dashboard\/scores\?sessionId=3&amp;termId=7&amp;classId=14&amp;offeringId=801/
  );
  assert.doesNotMatch(html, /\/dashboard\/broadsheet/);
  assert.doesNotMatch(html, /\/dashboard\/mastersheet/);
  assert.doesNotMatch(html, /\/dashboard\/scratch-cards/);
  assert.doesNotMatch(html, /\/dashboard\/academic/);
});

test("Form TEACHER loads class rosters safely and progressive score-sheet + suspension activity respects bounds & cancellation", async () => {
  const { apiClient, dashboardApi, store, TeacherOverview } =
    await loadModules();

  const calls = [];
  const originalGet = apiClient.get;
  apiClient.get = async (url, config = {}) => {
    calls.push({ url, params: config.params || {} });
    if (url === "/api/academic/teachers/me/assignments") {
      return {
        data: {
          teacher: { id: 55, full_name: "Mrs. Grace Musa" },
          form_teacher_assignments: [
            {
              assignment_id: 401,
              school_class_id: 18,
              class_name: "JSS 3 Blue",
              academic_session_id: 3,
              session_name: "2026/2027",
              academic_term_id: 7,
              term_name: "First Term",
            },
          ],
          subject_teacher_assignments: [
            {
              assignment_id: 501,
              class_subject_offering_id: 901,
              subject_name: "English Language",
              subject_code: "ENG",
              school_class_id: 18,
              class_name: "JSS 3 Blue",
              academic_session_id: 3,
              session_name: "2026/2027",
              academic_term_id: 7,
              term_name: "First Term",
            },
          ],
        },
      };
    }
    if (url === "/api/academic/students") {
      return {
        data: [
          {
            id: 701,
            full_name: "Amina Sani",
            registration_number: "REG-701",
          },
          {
            id: 702,
            full_name: "David Eze",
            registration_number: "REG-702",
          },
        ],
      };
    }
    if (url === "/api/student-subject-scores/score-sheet") {
      return {
        data: {
          students: [
            { student_id: 701, score: { total_score: 78 } },
            { student_id: 702, score: null },
          ],
        },
      };
    }
    if (url === "/api/academic/score-entry-suspensions/status") {
      return {
        data: {
          is_suspended: true,
          scope: "CLASS",
          active_suspension: { reason: "Scores frozen for verification" },
        },
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  const teacherUser = {
    id: 55,
    full_name: "Mrs. Grace Musa",
    school_id: 9,
    school: { id: 9, name: "Horizon College" },
    roles: ["TEACHER"],
  };
  const perms = ["view_score_sheets", "enter_scores", "view_students"];

  let primaryData;
  let activityData;
  try {
    primaryData = await dashboardApi.fetchTeacherDashboardData({
      user: teacherUser,
    });
    activityData = await dashboardApi.fetchTeacherSubjectActivity({
      subjectAssignments: primaryData.subjectAssignments,
      permissions: perms,
    });

    const abortCtrl = new AbortController();
    abortCtrl.abort();
    const cancelledResult = await dashboardApi.fetchTeacherSubjectActivity({
      subjectAssignments: primaryData.subjectAssignments,
      permissions: perms,
      signal: abortCtrl.signal,
    });
    assert.equal(cancelledResult, null);
  } finally {
    apiClient.get = originalGet;
  }

  assert.equal(primaryData.formClassStats.length, 1);
  assert.equal(primaryData.formClassStats[0].studentCount, 2);
  assert.ok(!calls.some((c) => c.url.includes("/api/results/runs")));

  assert.deepEqual(activityData.progressByOffering[901], {
    total: 2,
    entered: 1,
    pending: 1,
    error: "",
  });
  assert.deepEqual(activityData.suspensionByClassTerm["18:7"], {
    is_suspended: true,
    scope: "CLASS",
    reason: "Scores frozen for verification",
    error: "",
  });

  const html = renderWithStoreAndRouter(
    React.createElement(TeacherOverview, {
      user: teacherUser,
      permissions: perms,
      dashboardData: primaryData,
    }),
    store
  );
  assert.match(html, /Form Teacher/);
  assert.match(html, /JSS 3 Blue/);
  assert.match(html, /2 Students/);
  assert.match(html, /Amina Sani/);
  assert.match(html, /REG-701/);
  assert.match(html, /\/dashboard\/my-classes\/401/);
});

test("Principal partial endpoint failure preserves available cards and exposes recoverable warning", async () => {
  const { apiClient, dashboardApi } = await loadModules();

  const originalGet = apiClient.get;
  apiClient.get = async (url) => {
    if (url === "/api/schools/7") {
      return { data: { id: 7, name: "Cedarcrest High" } };
    }
    if (url === "/api/academic/sessions") {
      return { data: [{ id: 1, name: "2026/2027", is_active: true }] };
    }
    if (url === "/api/academic/sessions/1/terms") {
      return { data: [] };
    }
    if (url === "/api/academic/classes") {
      return { data: [{ id: 10, name: "JSS 1" }] };
    }
    if (url === "/api/academic/subjects") {
      throw new Error("Subjects service temporarily unavailable");
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  let data;
  try {
    data = await dashboardApi.fetchPrincipalDashboardData({
      user: { id: 12, school_id: 7, roles: ["PRINCIPAL"] },
      permissions: [
        "manage_school",
        "manage_academic_sessions",
        "manage_classes",
        "manage_subjects",
      ],
    });
  } finally {
    apiClient.get = originalGet;
  }

  assert.equal(data.errorMessage, "");
  assert.equal(data.classesAvailable, true);
  assert.equal(data.subjectsAvailable, false);
  assert.ok(data.warnings.length >= 1);
});

test("Static styling, token hygiene, responsive rules, separated role pages, and App router wiring meet architecture requirements", async () => {
  const appSource = fs.readFileSync(
    path.join(ROOT_DIR, "src", "App.jsx"),
    "utf8"
  );
  assert.match(appSource, /DashboardOverviewPage/);
  assert.match(appSource, /element:\s*<DashboardOverviewPage \/>/);
  assert.match(appSource, /loader:\s*dashboardOverviewLoader/);

  const dispatcherSrc = fs.readFileSync(
    path.join(ROOT_DIR, "src", "pages", "DashboardOverviewPage.jsx"),
    "utf8"
  );
  for (const pageName of [
    "SuperAdminOverviewPage",
    "PrincipalOverviewPage",
    "IctAdminOverviewPage",
    "TeacherOverviewPage",
  ]) {
    assert.match(dispatcherSrc, new RegExp(pageName));
    const mod = await viteServer.ssrLoadModule(`/src/pages/${pageName}.jsx`);
    assert.equal(typeof mod.default, "function");
    assert.equal(typeof mod.loader, "function");
  }
  const dispatcherMod = await viteServer.ssrLoadModule(
    "/src/pages/DashboardOverviewPage.jsx"
  );
  assert.equal(typeof dispatcherMod.default, "function");
  assert.equal(typeof dispatcherMod.loader, "function");

  const teacherOverviewSrc = fs.readFileSync(
    path.join(
      ROOT_DIR,
      "src",
      "components",
      "TeacherOverview",
      "TeacherOverview.jsx"
    ),
    "utf8"
  );
  assert.doesNotMatch(
    teacherOverviewSrc,
    /getComputationRuns|resultsApi|reportsApi/
  );

  const cssFiles = [
    "src/components/PrincipalOverview/PrincipalOverview.module.css",
    "src/components/PrincipalOverview/PrincipalStatsGrid.module.css",
    "src/components/PrincipalOverview/AcademicReadinessCard.module.css",
    "src/components/PrincipalOverview/PrincipalQuickActions.module.css",
    "src/components/IctAdminOverview/IctAdminOverview.module.css",
    "src/components/IctAdminOverview/IctAdminStatsGrid.module.css",
    "src/components/IctAdminOverview/SetupChecklistCard.module.css",
    "src/components/IctAdminOverview/IctQuickActionsCard.module.css",
    "src/components/TeacherOverview/TeacherOverview.module.css",
    "src/components/TeacherOverview/TeacherStatsGrid.module.css",
    "src/components/TeacherOverview/TeacherSubjectTasksCard.module.css",
    "src/components/TeacherOverview/TeacherFormClassesCard.module.css",
  ];

  for (const relPath of cssFiles) {
    const css = fs.readFileSync(path.join(ROOT_DIR, relPath), "utf8");
    assert.doesNotMatch(
      css,
      /#[0-9a-fA-F]{3,8}\b/,
      `${relPath} must use src/index.css tokens instead of raw hex colors`
    );
    assert.match(
      css,
      /@media\s*\(max-width:/,
      `${relPath} must include responsive breakpoint styling`
    );
  }
});
