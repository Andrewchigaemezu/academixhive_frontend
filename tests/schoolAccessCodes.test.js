import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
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
    accessCodeApiMod,
    generateModalMod,
    detailsModalMod,
    tableMod,
    filtersMod,
    summaryMod,
  ] = await Promise.all([
    viteServer.ssrLoadModule("/src/api/apiClient.js"),
    viteServer.ssrLoadModule("/src/api/schoolAccessCodeApi.js"),
    viteServer.ssrLoadModule("/src/components/AccessCodes/GenerateAccessCodeModal.jsx"),
    viteServer.ssrLoadModule("/src/components/AccessCodes/AccessCodeDetailsModal.jsx"),
    viteServer.ssrLoadModule("/src/components/AccessCodes/AccessCodesTable.jsx"),
    viteServer.ssrLoadModule("/src/components/AccessCodes/AccessCodesFilters.jsx"),
    viteServer.ssrLoadModule("/src/components/AccessCodes/AccessCodesSummaryGrid.jsx"),
  ]);

  return {
    apiClient: apiClientMod.default,
    accessCodeApi: accessCodeApiMod,
    GenerateAccessCodeModal: generateModalMod.default,
    AccessCodeDetailsModal: detailsModalMod.default,
    AccessCodesTable: tableMod.default,
    AccessCodesFilters: filtersMod.default,
    AccessCodesSummaryGrid: summaryMod.default,
  };
}

test.after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

test("schoolAccessCodeApi exports single-use statuses without multi-use helpers or EXHAUSTED", async () => {
  const { accessCodeApi } = await loadModules();

  assert.deepEqual(accessCodeApi.VALID_ACCESS_CODE_STATUS_LIST, [
    "ACTIVE",
    "RESERVED",
    "REDEEMED",
    "REVOKED",
    "EXPIRED",
  ]);
  assert.equal("EXHAUSTED" in accessCodeApi.ACCESS_CODE_STATUSES, false);
  assert.equal("getRemainingUses" in accessCodeApi, false);
  assert.equal(accessCodeApi.MAX_BULK_GENERATION_COUNT, 100);
});

test("generateSchoolAccessCode and generateSchoolAccessCodesBulk omit max_uses completely", async () => {
  const { apiClient, accessCodeApi } = await loadModules();
  const originalPost = apiClient.post;
  const recordedCalls = [];

  apiClient.post = async (url, payload, config) => {
    recordedCalls.push({ url, payload, config });
    if (url.endsWith("/bulk")) {
      return {
        data: {
          count: payload.count,
          expires_at: null,
          items: [
            {
              id: 11,
              code: "ACADEMIXHIVE-004821QZKM",
              code_recoverable: true,
              issuer_id: 1,
              status: "ACTIVE",
              expires_at: null,
              created_at: "2026-12-30T10:00:00Z",
            },
          ],
          security_notice: "Save now",
        },
      };
    }
    return {
      data: {
        id: 10,
        code: "ACADEMIXHIVE-375821ABCD",
        code_recoverable: true,
        issuer_id: 1,
        status: "ACTIVE",
        expires_at: null,
        created_at: "2026-12-30T10:00:00Z",
        security_notice: "Save now",
      },
    };
  };

  try {
    await accessCodeApi.generateSchoolAccessCode({
      maxUses: 99, // ignored if a legacy caller still passed it
      expiresInDays: 14,
    });
    await accessCodeApi.generateSchoolAccessCode({});
    await accessCodeApi.generateSchoolAccessCodesBulk({
      count: 5,
      expiresInDays: 30,
    });
    await accessCodeApi.generateSchoolAccessCodesBulk({
      count: 3,
    });
  } finally {
    apiClient.post = originalPost;
  }

  assert.equal(recordedCalls.length, 4);

  assert.equal(recordedCalls[0].url, "/api/admin/school-access-codes");
  assert.deepEqual(recordedCalls[0].payload, { expires_in_days: 14 });
  assert.equal("max_uses" in recordedCalls[0].payload, false);

  assert.equal(recordedCalls[1].url, "/api/admin/school-access-codes");
  assert.deepEqual(recordedCalls[1].payload, {});
  assert.equal("max_uses" in recordedCalls[1].payload, false);

  assert.equal(recordedCalls[2].url, "/api/admin/school-access-codes/bulk");
  assert.deepEqual(recordedCalls[2].payload, { count: 5, expires_in_days: 30 });
  assert.equal("max_uses" in recordedCalls[2].payload, false);

  assert.equal(recordedCalls[3].url, "/api/admin/school-access-codes/bulk");
  assert.deepEqual(recordedCalls[3].payload, { count: 3 });
  assert.equal("max_uses" in recordedCalls[3].payload, false);
});

test("canRevokeCode allows unexpired ACTIVE and RESERVED for issuing Super Admin only", async () => {
  const { accessCodeApi } = await loadModules();
  const issuer = { id: 7 };
  const otherAdmin = { id: 9 };

  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 1, issuer_id: 7, status: "ACTIVE", is_expired: false },
      issuer
    ),
    true
  );
  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 2, issuer_id: 7, status: "RESERVED", is_expired: false },
      issuer
    ),
    true
  );
  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 3, issuer_id: 7, status: "ACTIVE", is_expired: true },
      issuer
    ),
    false
  );
  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 4, issuer_id: 7, status: "REDEEMED", is_expired: false },
      issuer
    ),
    false
  );
  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 5, issuer_id: 7, status: "REVOKED", is_expired: false },
      issuer
    ),
    false
  );
  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 6, issuer_id: 7, status: "EXPIRED", is_expired: true },
      issuer
    ),
    false
  );
  assert.equal(
    accessCodeApi.canRevokeCode(
      { id: 7, issuer_id: 7, status: "ACTIVE", is_expired: false },
      otherAdmin
    ),
    false
  );
});

test("AccessCodes components render single-use fields, quantity input, and zero stale multi-use terms", async () => {
  const {
    GenerateAccessCodeModal,
    AccessCodesTable,
    AccessCodesFilters,
    AccessCodesSummaryGrid,
  } = await loadModules();

  const modalHtml = renderToStaticMarkup(
    React.createElement(GenerateAccessCodeModal, {
      isOpen: true,
      onClose: () => {},
      onGenerated: () => {},
    })
  );

  assert.match(modalHtml, /Number of Codes to Generate/);
  assert.match(
    modalHtml,
    /Each access code can be used by only one school\. When a school application is approved, the code is permanently assigned to that school and its issuing Super Admin\./
  );
  assert.doesNotMatch(modalHtml, /Maximum Uses/i);
  assert.doesNotMatch(modalHtml, /max_uses/i);
  assert.doesNotMatch(modalHtml, /EXHAUSTED/);

  const tableHtml = renderToStaticMarkup(
    React.createElement(AccessCodesTable, {
      codes: [
        {
          id: 1,
          code: "ACADEMIXHIVE-375821ABCD",
          code_recoverable: true,
          issuer_id: 7,
          status: "RESERVED",
          created_at: "2026-12-30T10:00:00Z",
          expires_at: null,
          reserved_at: "2026-12-30T11:00:00Z",
          redeemed_at: null,
          is_expired: false,
          is_eligible: false,
        },
        {
          id: 2,
          code: null,
          code_recoverable: false,
          issuer_id: 7,
          status: "REDEEMED",
          created_at: "2026-12-30T10:00:00Z",
          expires_at: null,
          reserved_at: "2026-12-30T11:00:00Z",
          redeemed_at: "2026-12-30T12:00:00Z",
          is_expired: false,
          is_eligible: false,
        },
      ],
      totalServerItems: 2,
      currentUser: { id: 7, full_name: "Admin Alpha" },
    })
  );

  assert.match(tableHtml, /RESERVED/);
  assert.match(tableHtml, /REDEEMED/);
  assert.match(tableHtml, /ACADEMIXHIVE-375821ABCD/);
  assert.match(tableHtml, /Legacy code/);
  assert.match(tableHtml, /1 School/);
  assert.match(tableHtml, /Admin Alpha \(You\)/);
  assert.doesNotMatch(tableHtml, /#\d+/);
  assert.doesNotMatch(tableHtml, /ID \d+/);
  assert.doesNotMatch(tableHtml, /Code Prefix/);
  assert.doesNotMatch(tableHtml, /Max Uses/);
  assert.doesNotMatch(tableHtml, /Remaining/);
  assert.doesNotMatch(tableHtml, /EXHAUSTED/);

  const filtersHtml = renderToStaticMarkup(
    React.createElement(AccessCodesFilters, {
      onSearchChange: () => {},
      onStatusFilterChange: () => {},
    })
  );
  assert.match(filtersHtml, /Reserved/);
  assert.match(filtersHtml, /Redeemed/);
  assert.doesNotMatch(filtersHtml, /Exhausted/);

  const summaryHtml = renderToStaticMarkup(
    React.createElement(AccessCodesSummaryGrid, {
      summary: {
        total: 10,
        active: 4,
        reserved: 2,
        redeemed: 2,
        revoked: 1,
        expired: 1,
      },
    })
  );
  assert.match(summaryHtml, /Reserved/);
  assert.match(summaryHtml, /Redeemed/);
  assert.doesNotMatch(summaryHtml, /Exhausted/);
});
