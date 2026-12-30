import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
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
    scratchApiMod,
    resultsApiMod,
    storeMod,
    sliceMod,
    navConfigMod,
    workspaceMod,
    summaryMod,
    tableMod,
    paginationMod,
    detailsModalMod,
    generateModalMod,
    printModalMod,
    runResultsMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/scratchCardsApi.js"),
    viteServer.ssrLoadModule("/src/api/resultsApi.js"),
    viteServer.ssrLoadModule("/src/app/store.js"),
    viteServer.ssrLoadModule("/src/features/scratchCards/scratchCardsSlice.js"),
    viteServer.ssrLoadModule(
      "/src/components/dashboardLayoutComponents/navigationConfig.js"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/ScratchCardsWorkspace.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/ScratchCardsSummaryGrid.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/ScratchCardsTable.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/ScratchCardsPagination.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/ScratchCardDetailsModal.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/GenerateScratchCardsModal.jsx"
    ),
    viteServer.ssrLoadModule(
      "/src/components/ScratchCards/ScratchCardPrintModal.jsx"
    ),
    viteServer.ssrLoadModule("/src/components/Results/RunResultsPanel.jsx"),
  ]);

  return {
    apiClient: apiClientMod.default,
    scratchApi: scratchApiMod,
    resultsApi: resultsApiMod,
    store: storeMod.default,
    slice: sliceMod,
    navConfig: navConfigMod,
    ScratchCardsWorkspace: workspaceMod.default,
    ScratchCardsSummaryGrid: summaryMod.default,
    ScratchCardsTable: tableMod.default,
    ScratchCardsPagination: paginationMod.default,
    ScratchCardDetailsModal: detailsModalMod.default,
    GenerateScratchCardsModal: generateModalMod.default,
    ScratchCardPrintModal: printModalMod.default,
    RunResultsPanel: runResultsMod.default,
  };
}

test.after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

test("authorization and navigation enforce platform SUPER_ADMIN + print_scratch_cards only", async () => {
  const { scratchApi, navConfig } = await loadModules();

  const superAdmin = {
    id: 1,
    school_id: null,
    roles: ["SUPER_ADMIN"],
    permissions: ["print_scratch_cards", "view_results"],
  };
  const principal = {
    id: 2,
    school_id: 5,
    roles: ["PRINCIPAL"],
    permissions: ["view_results", "manage_result_computation"],
  };
  const ictAdmin = {
    id: 3,
    school_id: 5,
    roles: ["ICT_ADMIN"],
    permissions: ["view_results"],
  };
  const teacher = {
    id: 4,
    school_id: 5,
    roles: ["TEACHER"],
    permissions: ["enter_scores"],
  };
  const schoolBoundSuperAdmin = {
    id: 5,
    school_id: 5,
    roles: ["SUPER_ADMIN"],
    permissions: ["print_scratch_cards"],
  };
  const unpermittedSuperAdmin = {
    id: 6,
    school_id: null,
    roles: ["SUPER_ADMIN"],
    permissions: ["view_schools"],
  };

  assert.equal(
    scratchApi.resolveScratchCardAuthContext(
      superAdmin,
      superAdmin.roles,
      superAdmin.permissions,
      { id: 5, name: "Sunrise Academy" }
    ).canManageScratchCards,
    true
  );

  for (const deniedUser of [
    principal,
    ictAdmin,
    teacher,
    schoolBoundSuperAdmin,
    unpermittedSuperAdmin,
  ]) {
    assert.equal(
      scratchApi.resolveScratchCardAuthContext(
        deniedUser,
        deniedUser.roles,
        deniedUser.permissions,
        { id: 5, name: "Sunrise Academy" }
      ).canManageScratchCards,
      false
    );
  }

  const hasNav = (user) =>
    navConfig
      .getVisibleNavItems(navConfig.DASHBOARD_NAV_ITEMS, user)
      .some((item) => item.id === "scratch-cards");

  assert.equal(hasNav(superAdmin), true);
  assert.equal(hasNav(principal), false);
  assert.equal(hasNav(ictAdmin), false);
  assert.equal(hasNav(teacher), false);
  assert.equal(hasNav(unpermittedSuperAdmin), false);
});

test("result-access coverage enforcement preserves no-SUPER_ADMIN exemption", async () => {
  const { resultsApi, RunResultsPanel } = await loadModules();

  const coverageError = {
    status: 403,
    code: "SCRATCH_CARD_COVERAGE_INCOMPLETE",
    message: "Scratch Card coverage is incomplete.",
    coverage: {
      total_students: 25,
      covered_students: 23,
      missing_students: 2,
    },
  };

  assert.equal(resultsApi.isScratchCardCoverageError(coverageError), true);

  const html = renderToStaticMarkup(
    React.createElement(RunResultsPanel, {
      run: { id: 10, status: "PUBLISHED", version_number: 1, student_count: 25 },
      results: [],
      errorInfo: coverageError,
      onBack: () => {},
    })
  );

  assert.match(html, /23 of 25 students covered/);
  assert.match(html, /2 missing active Scratch Cards/);
});

test("scratchCardsApi enforces backend endpoint contracts, reprint rules, and empty-body lifecycle calls", async () => {
  const { apiClient, scratchApi } = await loadModules();
  const originalGet = apiClient.get;
  const originalPost = apiClient.post;
  const recorded = [];

  apiClient.get = async (url, config) => {
    recorded.push({ method: "GET", url, config });
    if (url === "/api/scratch-cards/12") {
      return { data: { id: 12, status: "ACTIVE", usage_count: 2 } };
    }
    return { data: [] };
  };

  apiClient.post = async (url, payload, config) => {
    recorded.push({ method: "POST", url, payload, config });
    return { data: { ok: true, items: [] } };
  };

  try {
    await scratchApi.listScratchCards({
      schoolId: 3,
      academicSessionId: 8,
      academicTermId: 14,
      schoolClassId: 22,
      status: "ACTIVE",
      page: 2,
      perPage: 50,
    });
    await scratchApi.getScratchCardById(12);
    await scratchApi.generateScratchCard({
      schoolId: 3,
      studentId: 99,
      academicSessionId: 8,
      academicTermId: 14,
    });
    await scratchApi.generateScratchCardsBulk({
      schoolId: 3,
      studentIds: [99, 100, 99],
      academicSessionId: 8,
      academicTermId: 14,
    });
    await scratchApi.generateScratchCardsForRoster({
      schoolId: 3,
      academicSessionId: 8,
      academicTermId: 14,
      schoolClassId: 22,
    });
    await scratchApi.generateScratchCardsForSchool({
      schoolId: 3,
      academicSessionId: 8,
      academicTermId: 14,
    });
    await scratchApi.revokeScratchCard(12);
    await scratchApi.replaceScratchCard(12);
    await scratchApi.reprintScratchCards({
      schoolId: 3,
      cardIds: [12, 13],
      page: 9,
      perPage: 50,
    });
    await scratchApi.reprintScratchCards({
      schoolId: 3,
      academicSessionId: 8,
      academicTermId: 14,
      schoolClassId: 22,
      page: 1,
      perPage: 100,
    });
  } finally {
    apiClient.get = originalGet;
    apiClient.post = originalPost;
  }

  assert.equal(recorded[0].url, "/api/scratch-cards");
  assert.deepEqual(recorded[0].config.params, {
    school_id: 3,
    school_class_id: 22,
    academic_session_id: 8,
    academic_term_id: 14,
    status: "ACTIVE",
    page: 2,
    per_page: 50,
  });

  assert.equal(recorded[1].url, "/api/scratch-cards/12");

  assert.equal(recorded[2].url, "/api/scratch-cards");
  assert.deepEqual(recorded[2].payload, {
    school_id: 3,
    student_id: 99,
    academic_session_id: 8,
    academic_term_id: 14,
  });

  assert.equal(recorded[3].url, "/api/scratch-cards/bulk");
  assert.deepEqual(recorded[3].payload.student_ids, [99, 100]);

  assert.equal(recorded[4].url, "/api/scratch-cards/roster");
  assert.deepEqual(recorded[4].payload, {
    school_id: 3,
    academic_session_id: 8,
    academic_term_id: 14,
    school_class_id: 22,
  });

  assert.equal(recorded[5].url, "/api/scratch-cards/school");
  assert.deepEqual(recorded[5].payload, {
    school_id: 3,
    academic_session_id: 8,
    academic_term_id: 14,
  });

  assert.equal(recorded[6].url, "/api/scratch-cards/12/revoke");
  assert.equal(recorded[6].payload, undefined);

  assert.equal(recorded[7].url, "/api/scratch-cards/12/replace");
  assert.equal(recorded[7].payload, undefined);

  // Explicit card_ids mode omits page/per_page per backend contract
  assert.equal(recorded[8].url, "/api/scratch-cards/reprint");
  assert.deepEqual(recorded[8].payload, {
    school_id: 3,
    card_ids: [12, 13],
  });

  // Criteria reprint mode sends session, term, optional class, and page/per_page
  assert.equal(recorded[9].url, "/api/scratch-cards/reprint");
  assert.deepEqual(recorded[9].payload, {
    school_id: 3,
    academic_session_id: 8,
    academic_term_id: 14,
    school_class_id: 22,
    page: 1,
    per_page: 100,
  });
});

test("Redux scratchCards slice prevents stale responses, resets on school switch, and refreshes after revoke", async () => {
  const { apiClient, store, slice } = await loadModules();
  const originalGet = apiClient.get;
  const originalPost = apiClient.post;

  let resolveOlderReq;
  let callIndex = 0;
  let currentCardStatus = "ACTIVE";

  apiClient.get = (url) => {
    if (url === "/api/scratch-cards") {
      callIndex += 1;
      if (callIndex === 1) {
        return new Promise((resolve) => {
          resolveOlderReq = () =>
            resolve({ data: [{ id: 101, student_name: "STALE RECORD" }] });
        });
      }
      return Promise.resolve({
        data: [
          {
            id: 202,
            school_id: 7,
            student_name: "Fresh Student",
            status: currentCardStatus,
            usage_count: 1,
            created_at: "2026-12-30T12:00:00Z",
          },
        ],
      });
    }
    return Promise.resolve({ data: null });
  };

  apiClient.post = async (url) => {
    if (url === "/api/scratch-cards/202/revoke") {
      currentCardStatus = "REVOKED";
      return {
        data: {
          id: 202,
          school_id: 7,
          student_name: "Fresh Student",
          status: "REVOKED",
          usage_count: 1,
          revoked_at: "2026-12-30T13:00:00Z",
        },
      };
    }
    return { data: {} };
  };

  try {
    store.dispatch(slice.resetScratchCardsForSchool(5));
    const p1 = store.dispatch(slice.fetchScratchCards({ schoolId: 5 }));

    store.dispatch(slice.resetScratchCardsForSchool(7));
    await store.dispatch(slice.fetchScratchCards({ schoolId: 7 }));

    resolveOlderReq();
    await p1;

    const afterRace = store.getState().scratchCards;
    assert.equal(afterRace.schoolId, 7);
    assert.equal(afterRace.items.length, 1);
    assert.equal(afterRace.items[0].id, 202);
    assert.equal(afterRace.items[0].student_name, "Fresh Student");

    await store.dispatch(slice.revokeScratchCardThunk(202));
    const afterRevoke = store.getState().scratchCards;
    assert.equal(afterRevoke.items[0].status, "REVOKED");
  } finally {
    apiClient.get = originalGet;
    apiClient.post = originalPost;
    store.dispatch(slice.resetScratchCardsForSchool(null));
  }
});

test("dataset stats, search, sort, UI states, details, whole-school outcome, and printable view render accurately", async () => {
  const {
    scratchApi,
    store,
    ScratchCardsWorkspace,
    ScratchCardsSummaryGrid,
    ScratchCardsTable,
    ScratchCardsPagination,
    ScratchCardDetailsModal,
    GenerateScratchCardsModal,
    ScratchCardPrintModal,
  } = await loadModules();

  const sampleCards = [
    {
      id: 1,
      school_id: 5,
      school_name: "Sunrise Academy",
      student_id: 10,
      student_name: "Ada Obi",
      registration_number: "SUN-2026-001",
      school_class_id: 4,
      class_name: "JS 1 A",
      academic_session_id: 8,
      session_name: "2025/2026",
      academic_term_id: 14,
      term_name: "First Term",
      status: "ACTIVE",
      usage_count: 3,
      first_used_at: "2026-10-01T10:00:00Z",
      last_used_at: "2026-10-05T12:00:00Z",
      created_by_name: "Platform Admin",
      created_at: "2026-09-20T09:00:00Z",
    },
    {
      id: 2,
      school_id: 5,
      school_name: "Sunrise Academy",
      student_id: 11,
      student_name: "Bola Musa",
      registration_number: "SUN-2026-002",
      school_class_id: 4,
      class_name: "JS 1 A",
      academic_session_id: 8,
      session_name: "2025/2026",
      academic_term_id: 14,
      term_name: "First Term",
      status: "REVOKED",
      usage_count: 0,
      created_by_name: "Platform Admin",
      created_at: "2026-09-21T09:00:00Z",
      revoked_at: "2026-09-22T09:00:00Z",
    },
  ];

  const stats = scratchApi.deriveLoadedScratchCardStats(sampleCards);
  assert.equal(stats.totalLoaded, 2);
  assert.equal(stats.activeCount, 1);
  assert.equal(stats.revokedCount, 1);
  assert.equal(stats.usedCount, 1);
  assert.equal(stats.totalRedemptions, 3);
  assert.equal(stats.sessionTermGroups.length, 1);

  const searchFiltered = scratchApi.filterAndSortScratchCards(sampleCards, {
    searchQuery: "SC-000001",
    sortBy: "usage_desc",
  });
  assert.equal(searchFiltered.length, 1);
  assert.equal(searchFiltered[0].student_name, "Ada Obi");

  // Access denied for PRINCIPAL
  const deniedHtml = renderToStaticMarkup(
    React.createElement(
      Provider,
      { store },
      React.createElement(ScratchCardsWorkspace, {
        authContext: {
          canManageScratchCards: false,
          isPlatformSuperAdmin: false,
          targetSchool: null,
          targetSchoolId: null,
        },
      })
    )
  );
  assert.match(deniedHtml, /Owning platform SUPER_ADMIN access required/);

  // Summary + Loading + Empty + Pagination
  const summaryHtml = renderToStaticMarkup(
    React.createElement(ScratchCardsSummaryGrid, {
      items: sampleCards,
      page: 1,
      perPage: 50,
    })
  );
  assert.match(summaryHtml, /2025\/2026/);
  assert.match(summaryHtml, /Redemptions Recorded/);

  const loadingTableHtml = renderToStaticMarkup(
    React.createElement(ScratchCardsTable, { isLoading: true, cards: [] })
  );
  assert.match(loadingTableHtml, /Loading scratch cards/);

  const emptyTableHtml = renderToStaticMarkup(
    React.createElement(ScratchCardsTable, {
      isLoading: false,
      cards: [],
      totalLoadedOnPage: 0,
    })
  );
  assert.match(emptyTableHtml, /No scratch cards found/);

  const paginationHtml = renderToStaticMarkup(
    React.createElement(ScratchCardsPagination, {
      page: 2,
      perPage: 50,
      loadedCount: 50,
      hasNextPage: true,
    })
  );
  assert.match(paginationHtml, /Page 2/);
  assert.match(paginationHtml, /Previous/);
  assert.match(paginationHtml, /Next/);

  // Details modal never exposes plaintext PIN
  const detailsHtml = renderToStaticMarkup(
    React.createElement(ScratchCardDetailsModal, {
      isOpen: true,
      card: sampleCards[0],
    })
  );
  assert.match(detailsHtml, /SC-000001/);
  assert.match(detailsHtml, /SUN-2026-001/);
  assert.match(detailsHtml, /Plaintext PIN protected in metadata views/);

  // Whole-school generation result displays generated + skipped duplicate & ineligible reasons
  const genModalHtml = renderToStaticMarkup(
    React.createElement(GenerateScratchCardsModal, {
      isOpen: true,
      schoolId: 5,
      schoolName: "Sunrise Academy",
      sessions: [{ id: 8, name: "2025/2026" }],
      generationResult: {
        mode: "school",
        generatedCount: 1,
        skippedExistingCount: 1,
        skippedExisting: [
          {
            student_id: 10,
            registration_number: "SUN-2026-001",
            existing_card_id: 1,
            reason:
              "Student already has an ACTIVE scratch card for the selected academic session and term.",
          },
        ],
        skippedIneligibleCount: 1,
        skippedIneligible: [
          {
            student_id: 19,
            registration_number: "SUN-2026-019",
            reason: "Student account is inactive.",
          },
        ],
        items: [{ card: sampleCards[0], pin: "012345678901" }],
      },
    })
  );
  assert.match(genModalHtml, /Generation Completed \(1 created\)/);
  assert.match(genModalHtml, /SUN-2026-001/);
  assert.match(genModalHtml, /Student account is inactive/);
  assert.match(genModalHtml, /Print Generated Cards \(1\)/);

  // Print modal formats card credentials cleanly
  const printHtml = renderToStaticMarkup(
    React.createElement(ScratchCardPrintModal, {
      printSheet: {
        title: "Test Print Sheet",
        subtitle: "Sunrise Academy",
        items: [{ card: sampleCards[0], pin: "012345678901" }],
      },
    })
  );
  assert.match(printHtml, /Sunrise Academy/);
  assert.match(printHtml, /SC-000001/);
  assert.match(printHtml, /SUN-2026-001/);
  assert.match(printHtml, /0123-4567-8901/);
});

test("ScratchCards CSS modules use src/index.css tokens, responsive breakpoints, and @media print", () => {
  const dir = path.resolve("src/components/ScratchCards");
  const cssFiles = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".module.css"));

  assert.ok(cssFiles.length >= 7);

  let combinedCss = "";
  for (const file of cssFiles) {
    const content = fs.readFileSync(path.join(dir, file), "utf-8");
    assert.doesNotMatch(
      content,
      /#[0-9a-fA-F]{3,6}/,
      `Disallowed hardcoded hex color in ${file}`
    );
    combinedCss += `\n${content}`;
  }

  assert.match(combinedCss, /var\(--primary\)/);
  assert.match(combinedCss, /var\(--surface\)/);
  assert.match(combinedCss, /@media \(max-width: 640px\)/);
  assert.match(combinedCss, /@media print/);
});
