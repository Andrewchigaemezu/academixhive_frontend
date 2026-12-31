import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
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

  const [
    apiClientMod,
    reportsApiMod,
    storeMod,
    reportsSliceMod,
    navConfigMod,
    reportHeaderMod,
    broadsheetViewMod,
    masterSheetViewMod,
    masterStudentModalMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/reportsApi.js"),
    viteServer.ssrLoadModule("/src/app/store.js"),
    viteServer.ssrLoadModule("/src/features/reports/reportsSlice.js"),
    viteServer.ssrLoadModule(
      "/src/components/dashboardLayoutComponents/navigationConfig.js"
    ),
    viteServer.ssrLoadModule(
      "/src/components/Reports/ReportContextHeader.jsx"
    ),
    viteServer.ssrLoadModule("/src/components/Reports/BroadsheetView.jsx"),
    viteServer.ssrLoadModule("/src/components/Reports/MasterSheetView.jsx"),
    viteServer.ssrLoadModule(
      "/src/components/Reports/MasterSheetStudentModal.jsx"
    ),
  ]);

  return {
    apiClient: apiClientMod.default,
    reportsApi: reportsApiMod,
    store: storeMod.default,
    slice: reportsSliceMod,
    navConfig: navConfigMod,
    ReportContextHeader: reportHeaderMod.default,
    BroadsheetView: broadsheetViewMod.default,
    MasterSheetView: masterSheetViewMod.default,
    MasterSheetStudentModal: masterStudentModalMod.default,
  };
}

test.after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

test("RBAC and navigation enforce view_broadsheets, view_master_sheets, view_results, and role restrictions", async () => {
  const { reportsApi, navConfig } = await loadModules();

  const superAdmin = {
    id: 1,
    school_id: null,
    roles: ["SUPER_ADMIN"],
    permissions: [
      "view_broadsheets",
      "view_master_sheets",
      "view_results",
      "print_scratch_cards",
    ],
  };
  const principal = {
    id: 2,
    school_id: 4,
    roles: ["PRINCIPAL"],
    permissions: ["view_broadsheets", "view_master_sheets", "view_results"],
  };
  const ictAdminBroadsheetOnly = {
    id: 3,
    school_id: 4,
    roles: ["ICT_ADMIN"],
    permissions: ["view_broadsheets", "view_results"],
  };
  const teacher = {
    id: 4,
    school_id: 4,
    roles: ["TEACHER"],
    permissions: ["view_results", "enter_scores"],
  };
  const missingViewResults = {
    id: 5,
    school_id: 4,
    roles: ["PRINCIPAL"],
    permissions: ["view_broadsheets", "view_master_sheets"],
  };

  // SUPER_ADMIN without activeSchool still lacks targetSchoolId until explicitly selected
  const superNoSchool = reportsApi.resolveReportsAuthContext(
    superAdmin,
    superAdmin.roles,
    superAdmin.permissions,
    null
  );
  assert.equal(superNoSchool.canViewBroadsheets, true);
  assert.equal(superNoSchool.canViewMasterSheets, true);
  assert.equal(superNoSchool.targetSchoolId, null);

  const superWithSchool = reportsApi.resolveReportsAuthContext(
    superAdmin,
    superAdmin.roles,
    superAdmin.permissions,
    { id: 4, name: "Beacon Academy" }
  );
  assert.equal(superWithSchool.targetSchoolId, 4);

  const principalCtx = reportsApi.resolveReportsAuthContext(
    { ...principal, school: { id: 4, name: "Beacon Academy" } },
    principal.roles,
    principal.permissions,
    null
  );
  assert.equal(principalCtx.canViewBroadsheets, true);
  assert.equal(principalCtx.canViewMasterSheets, true);
  assert.equal(principalCtx.targetSchoolId, 4);

  const ictCtx = reportsApi.resolveReportsAuthContext(
    { ...ictAdminBroadsheetOnly, school: { id: 4, name: "Beacon Academy" } },
    ictAdminBroadsheetOnly.roles,
    ictAdminBroadsheetOnly.permissions,
    null
  );
  assert.equal(ictCtx.canViewBroadsheets, true);
  assert.equal(ictCtx.canViewMasterSheets, false);

  const teacherCtx = reportsApi.resolveReportsAuthContext(
    teacher,
    teacher.roles,
    teacher.permissions,
    null
  );
  assert.equal(teacherCtx.isTeacherOnly, true);
  assert.equal(teacherCtx.canViewBroadsheets, false);
  assert.equal(teacherCtx.canViewMasterSheets, false);

  const missingViewResultsCtx = reportsApi.resolveReportsAuthContext(
    missingViewResults,
    missingViewResults.roles,
    missingViewResults.permissions,
    null
  );
  assert.equal(missingViewResultsCtx.canViewBroadsheets, false);
  assert.equal(missingViewResultsCtx.canViewMasterSheets, false);

  // Navigation visibility
  const navIdsFor = (user) =>
    navConfig
      .getVisibleNavItems(navConfig.DASHBOARD_NAV_ITEMS, user)
      .map((item) => item.id);

  assert.ok(navIdsFor(superAdmin).includes("broadsheet"));
  assert.ok(navIdsFor(superAdmin).includes("mastersheet"));
  assert.ok(navIdsFor(principal).includes("broadsheet"));
  assert.ok(navIdsFor(principal).includes("mastersheet"));
  assert.ok(navIdsFor(ictAdminBroadsheetOnly).includes("broadsheet"));
  assert.equal(
    navIdsFor(ictAdminBroadsheetOnly).includes("mastersheet"),
    false
  );
  assert.equal(navIdsFor(teacher).includes("broadsheet"), false);
  assert.equal(navIdsFor(teacher).includes("mastersheet"), false);
});

test("reportsApi sends exact broadsheet/master-sheet queries and parses coverage errors from blob exports", async () => {
  const { apiClient, reportsApi } = await loadModules();
  const originalGet = apiClient.get;
  const calls = [];

  apiClient.get = async (url, config) => {
    calls.push({ url, config });
    if (url.endsWith("/export") && config?.params?.format === "csv") {
      return {
        status: 403,
        headers: {},
        data: new Blob(
          [
            JSON.stringify({
              error: "Scratch Card coverage is incomplete.",
              code: "SCRATCH_CARD_COVERAGE_INCOMPLETE",
              coverage: {
                total_students: 20,
                covered_students: 17,
                missing_students: 3,
              },
            }),
          ],
          { type: "application/json" }
        ),
      };
    }
    if (url.endsWith("/export")) {
      return {
        status: 200,
        headers: {
          "content-disposition": 'attachment; filename="broadsheet_report.xlsx"',
        },
        data: new Blob(["fake-xlsx"], { type: "application/octet-stream" }),
      };
    }
    return { status: 200, data: { ok: true } };
  };

  try {
    await reportsApi.getBroadsheetReport({
      schoolId: 4,
      academicSessionId: 10,
      academicTermId: 15,
      schoolClassId: 21,
      detailLevel: "full",
    });

    await reportsApi.getMasterSheetReport({
      schoolId: 4,
      academicSessionId: 10,
      academicTermId: 15,
      schoolClassId: 21,
    });

    const exported = await reportsApi.exportBroadsheetReport({
      schoolId: 4,
      academicSessionId: 10,
      academicTermId: 15,
      schoolClassId: 21,
      detailLevel: "summary",
      format: "xlsx",
    });
    assert.equal(exported.filename, "broadsheet_report.xlsx");

    await assert.rejects(
      () =>
        reportsApi.exportMasterSheetReport({
          schoolId: 4,
          academicSessionId: 10,
          academicTermId: 15,
          schoolClassId: 21,
          format: "csv",
        }),
      (err) => {
        assert.equal(reportsApi.isReportCoverageBlockedError(err), true);
        assert.deepEqual(err.coverage, {
          total_students: 20,
          covered_students: 17,
          missing_students: 3,
        });
        return true;
      }
    );
  } finally {
    apiClient.get = originalGet;
  }

  assert.equal(calls[0].url, "/api/reports/broadsheet");
  assert.deepEqual(calls[0].config.params, {
    school_class_id: 21,
    academic_term_id: 15,
    detail_level: "full",
    school_id: 4,
    academic_session_id: 10,
  });

  assert.equal(calls[1].url, "/api/reports/master-sheet");
  assert.deepEqual(calls[1].config.params, {
    school_class_id: 21,
    academic_term_id: 15,
    school_id: 4,
    academic_session_id: 10,
  });

  assert.equal(calls[2].url, "/api/reports/broadsheet/export");
  assert.deepEqual(calls[2].config.params, {
    school_class_id: 21,
    academic_term_id: 15,
    detail_level: "summary",
    format: "xlsx",
    school_id: 4,
    academic_session_id: 10,
  });
});

test("Redux reports slice prevents stale data across school/context switches and clears data on Scratch Card denial", async () => {
  const { apiClient, store, slice } = await loadModules();
  const originalGet = apiClient.get;

  let resolveOldRequest;
  let fetchCount = 0;

  apiClient.get = async (url) => {
    fetchCount += 1;
    if (url === "/api/reports/broadsheet") {
      if (fetchCount === 1) {
        return new Promise((resolve) => {
          resolveOldRequest = () =>
            resolve({ data: { stale: true, rows: [{ student_id: 999 }] } });
        });
      }
      if (fetchCount === 2) {
        return {
          data: {
            run: { id: 1, computation_version: 2, status: "PUBLISHED" },
            columns: [],
            rows: [{ student_id: 50, full_name: "Valid Student" }],
          },
        };
      }
      throw {
        status: 403,
        code: "SCRATCH_CARD_COVERAGE_INCOMPLETE",
        message: "Coverage incomplete.",
        coverage: { total_students: 2, covered_students: 1, missing_students: 1 },
        isNormalizedApiError: true,
      };
    }

    if (url === "/api/reports/master-sheet") {
      throw {
        status: 403,
        code: "SCRATCH_CARD_COVERAGE_INCOMPLETE",
        message: "Coverage incomplete for master sheet.",
        coverage: { total_students: 10, covered_students: 8, missing_students: 2 },
        isNormalizedApiError: true,
      };
    }

    return { data: null };
  };

  try {
    // Race condition: slow request for School 4 vs newer request for School 7
    store.dispatch(slice.resetBroadsheetForSchool(4));
    const oldPromise = store.dispatch(
      slice.fetchBroadsheetReport({
        schoolId: 4,
        academicSessionId: 1,
        academicTermId: 2,
        schoolClassId: 3,
        isSuperAdmin: true,
      })
    );

    store.dispatch(slice.resetBroadsheetForSchool(7));
    await store.dispatch(
      slice.fetchBroadsheetReport({
        schoolId: 7,
        academicSessionId: 10,
        academicTermId: 20,
        schoolClassId: 30,
        isSuperAdmin: true,
      })
    );

    resolveOldRequest();
    await oldPromise;

    let bState = store.getState().reports.broadsheet;
    assert.equal(bState.schoolId, 7);
    assert.equal(bState.data.rows.length, 1);
    assert.equal(bState.data.rows[0].full_name, "Valid Student");

    // Switching context immediately clears loaded report data
    store.dispatch(slice.updateBroadsheetContext({ schoolClassId: "31" }));
    bState = store.getState().reports.broadsheet;
    assert.equal(bState.data, null);

    // Scratch card denial clears any previously cached data even for SUPER_ADMIN
    await assert.rejects(() =>
      store.dispatch(
        slice.fetchBroadsheetReport({
          schoolId: 7,
          academicSessionId: 10,
          academicTermId: 20,
          schoolClassId: 31,
          isSuperAdmin: true,
        })
      )
    );
    bState = store.getState().reports.broadsheet;
    assert.equal(bState.data, null);
    assert.equal(bState.errorInfo.code, "SCRATCH_CARD_COVERAGE_INCOMPLETE");
    assert.equal(bState.errorInfo.coverage.missing_students, 1);

    // Master Sheet denial clears data too
    store.dispatch(slice.resetMasterSheetForSchool(7));
    await assert.rejects(() =>
      store.dispatch(
        slice.fetchMasterSheetReport({
          schoolId: 7,
          academicSessionId: 10,
          academicTermId: 20,
          schoolClassId: 31,
          isSuperAdmin: true,
        })
      )
    );
    const mState = store.getState().reports.masterSheet;
    assert.equal(mState.data, null);
    assert.equal(mState.errorInfo.code, "SCRATCH_CARD_COVERAGE_INCOMPLETE");
  } finally {
    apiClient.get = originalGet;
    store.dispatch(slice.resetBroadsheetForSchool(null));
    store.dispatch(slice.resetMasterSheetForSchool(null));
  }
});

test("Broadsheet renders summary, full, missing scores, genuine zero scores, stats, and empty/denial states", async () => {
  const {
    store,
    ReportContextHeader,
    BroadsheetView,
  } = await loadModules();

  const sharedContext = {
    school: { id: 4, name: "Beacon Academy" },
    academic_session: { id: 10, name: "2025/2026" },
    academic_term: { id: 15, name: "First Term", term_number: 1 },
    school_class: { id: 21, level: "JS 2", arm: "B" },
    run: {
      id: 99,
      computation_version: 2,
      status: "PUBLISHED",
      is_active: true,
      divisor: 2,
      student_count: 1,
      ca_weight: 40,
      exam_weight: 60,
    },
    columns: [
      {
        subject_id: 1,
        class_subject_offering_id: 11,
        name: "Mathematics",
        code: "MTH",
        display_order: 1,
        stats: { highest: 88, lowest: 0, average: 44 },
      },
      {
        subject_id: 2,
        class_subject_offering_id: 12,
        name: "English",
        code: "ENG",
        display_order: 2,
        stats: { highest: null, lowest: null, average: null },
      },
    ],
    summary: { student_count: 1, subject_count: 2, class_average: 44 },
  };

  const summaryPayload = {
    ...sharedContext,
    detail_level: "summary",
    rows: [
      {
        student_id: 100,
        registration_number: "BEA-001",
        full_name: "Chinedu Okoro",
        total_score: 0,
        divisor: 2,
        final_average: 0,
        position: null,
        class_size: 1,
        is_access_blocked: false,
        scores: {
          "1": { subject_id: 1, total_score: 0, grade: "F", is_score_missing: false },
          "2": { subject_id: 2, total_score: null, grade: null, is_score_missing: true },
        },
      },
    ],
  };

  const summaryHtml = renderToStaticMarkup(
    React.createElement(BroadsheetView, {
      data: summaryPayload,
      hasSelectedContext: true,
      hasError: false,
    })
  );
  assert.match(summaryHtml, /Chinedu Okoro/);
  assert.match(summaryHtml, /BEA-001/);
  assert.match(summaryHtml, /Mathematics/);
  assert.match(summaryHtml, />0</);
  assert.match(summaryHtml, /Missing/);
  assert.match(summaryHtml, /Class Highest/);

  const fullPayload = {
    ...sharedContext,
    detail_level: "full",
    rows: [
      {
        student_id: 100,
        registration_number: "BEA-001",
        full_name: "Chinedu Okoro",
        total_score: 88,
        divisor: 2,
        final_average: 44,
        position: 1,
        class_size: 1,
        is_access_blocked: true,
        scores: {
          "1": {
            subject_id: 1,
            ca_score: 35,
            exam_score: 53,
            total_score: 88,
            grade: "A",
            remark: "Excellent",
            is_score_missing: false,
          },
          "2": { subject_id: 2, is_score_missing: true },
        },
      },
    ],
  };

  const fullHtml = renderToStaticMarkup(
    React.createElement(BroadsheetView, {
      data: fullPayload,
      hasSelectedContext: true,
      hasError: false,
    })
  );
  assert.match(fullHtml, /CA:/);
  assert.match(fullHtml, /35/);
  assert.match(fullHtml, /53/);
  assert.match(fullHtml, /Excellent/);
  assert.match(fullHtml, /1st \/ 1/);
  assert.match(fullHtml, /Blocked/);

  // Coverage denial on SUPER_ADMIN renders explicit denial & hides partial data
  const deniedHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          ReportContextHeader,
          {
            reportType: "broadsheet",
            title: "Class Broadsheet",
            subtitle: "Subtitle",
            badgeLabel: "Broadsheet",
            authContext: {
              isSuperAdmin: true,
              permissions: ["view_broadsheets", "view_results", "print_scratch_cards"],
              canViewBroadsheets: true,
              targetSchool: { id: 4, name: "Beacon Academy" },
              targetSchoolId: 4,
            },
            selectedSessionId: "10",
            selectedTermId: "15",
            selectedClassId: "21",
            reportError: "Coverage required",
            reportErrorInfo: {
              status: 403,
              code: "SCRATCH_CARD_COVERAGE_INCOMPLETE",
              message: "Coverage required",
              coverage: { total_students: 20, covered_students: 19, missing_students: 1 },
            },
          },
          React.createElement(BroadsheetView, {
            data: summaryPayload,
            hasSelectedContext: true,
            hasError: true,
          })
        )
      )
    )
  );
  assert.match(deniedHtml, /Complete ACTIVE Scratch Card coverage required/);
  assert.match(deniedHtml, /Generate Missing Scratch Cards/);
  assert.doesNotMatch(deniedHtml, /Chinedu Okoro/);
});

test("MasterSheet renders authoritative ledger subcolumns, stats, and student inspection modal", async () => {
  const { MasterSheetView, MasterSheetStudentModal } = await loadModules();

  const masterPayload = {
    school: { id: 4, name: "Beacon Academy" },
    academic_session: { id: 10, name: "2025/2026" },
    academic_term: { id: 15, name: "First Term", term_number: 1 },
    school_class: { id: 21, level: "SS 1", arm: "A" },
    run: {
      id: 55,
      computation_version: 3,
      status: "COMPUTED",
      divisor: 1,
      student_count: 1,
      ca_weight: 40,
      exam_weight: 60,
    },
    subjects: [
      {
        subject_id: 7,
        class_subject_offering_id: 77,
        name: "Physics",
        code: "PHY",
        display_order: 1,
        stats: { highest: 91, lowest: 91, average: 91 },
      },
    ],
    students: [
      {
        student_id: 200,
        term_result_id: 800,
        registration_number: "BEA-099",
        full_name: "Zainab Bello",
        gender: "Female",
        total_score: 91,
        divisor: 1,
        final_average: 91,
        position: 1,
        class_size: 1,
        is_access_blocked: false,
        subject_results: [
          {
            subject_id: 7,
            class_subject_offering_id: 77,
            subject_name: "Physics",
            subject_code: "PHY",
            ca_score: 37,
            exam_score: 54,
            total_score: 91,
            ca_weight: 40,
            exam_weight: 60,
            grade: "A1",
            remark: "Distinction",
            is_score_missing: false,
          },
        ],
      },
    ],
  };

  const ledgerHtml = renderToStaticMarkup(
    React.createElement(MasterSheetView, {
      data: masterPayload,
      hasSelectedContext: true,
      hasError: false,
    })
  );
  assert.match(ledgerHtml, /Physics \(PHY\)/);
  assert.match(ledgerHtml, /CA \(40\)/);
  assert.match(ledgerHtml, /Exam \(60\)/);
  assert.match(ledgerHtml, /Zainab Bello/);
  assert.match(ledgerHtml, /BEA-099/);
  assert.match(ledgerHtml, /Distinction/);
  assert.match(ledgerHtml, /Class Highest \(Subject Total\)/);

  const modalHtml = renderToStaticMarkup(
    React.createElement(MasterSheetStudentModal, {
      student: masterPayload.students[0],
      caWeight: 40,
      examWeight: 60,
      onClose: () => {},
    })
  );
  assert.match(modalHtml, /Master Sheet Student Ledger/);
  assert.match(modalHtml, /Zainab Bello/);
  assert.match(modalHtml, /Physics/);
  assert.match(modalHtml, /Distinction/);
});

test("Reports CSS modules use src/index.css tokens and responsive breakpoints", () => {
  const dir = path.resolve("src/components/Reports");
  const cssFiles = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".module.css"));

  assert.ok(cssFiles.length >= 4);

  let combinedCss = "";
  for (const file of cssFiles) {
    const content = fs.readFileSync(path.join(dir, file), "utf-8");
    assert.doesNotMatch(
      content,
      /#[0-9a-fA-F]{3,6}/,
      `Disallowed raw hex color in ${file}`
    );
    combinedCss += `\n${content}`;
  }

  assert.match(combinedCss, /var\(--primary\)/);
  assert.match(combinedCss, /var\(--surface\)/);
  assert.match(combinedCss, /@media \(max-width: 720px\)/);
  assert.match(combinedCss, /@media \(max-width: 640px\)/);
});
