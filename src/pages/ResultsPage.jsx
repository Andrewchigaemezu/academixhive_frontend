import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import {
  RESULTS_TAB_IDS,
  resolveResultsAuthContext,
} from "../api/resultsApi";
import store from "../app/store";
import ComputationRunsTab from "../components/Results/ComputationRunsTab";
import ComputeResultsTab from "../components/Results/ComputeResultsTab";
import PublishUnlockTab from "../components/Results/PublishUnlockTab";
import ResultAccessBlockingTab from "../components/Results/ResultAccessBlockingTab";
import ResultsShell from "../components/Results/ResultsShell";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectAuth,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";
import { H4B } from "../utilities/H4";
import { P12B } from "../utilities/P12";
import P14 from "../utilities/P14";
import styles from "./ResultsPage.module.css";

const TAB_FOUNDATION_INFO = {
  compute: {
    title: "Compute Results",
    summary:
      "Execute atomic term result calculations for a selected academic session, term, and class. Captures CA/Exam weight snapshots and immutable grading-scale snapshots per run.",
    permissions: "manage_result_computation",
    endpoints: "POST /api/results/compute",
  },
  runs: {
    title: "Computation Runs",
    summary:
      "Filter and inspect active and historical computation run versions, student term totals, averages, subject score breakdowns, and missing-score indicators.",
    permissions: "view_results",
    endpoints:
      "GET /api/results/runs, GET /api/results/runs/<run_id>, GET /api/results/runs/<run_id>/students",
  },
  publish: {
    title: "Publish & Unlock",
    summary:
      "Control computation run lifecycle transitions: publish computed runs for external checking, unpublish back to computed, or unlock computed runs to re-open score entry.",
    permissions:
      "publish_results, unpublish_results, manage_result_computation",
    endpoints:
      "POST /api/results/runs/<run_id>/publish, POST /api/results/runs/<run_id>/unpublish, POST /api/results/runs/<run_id>/unlock",
  },
  "access-block": {
    title: "Result Access Blocking",
    summary:
      "Withhold or restore public scratch-card result access for individual computed student term results while preserving internal records across recomputations.",
    permissions: "view_results + block_result_access",
    endpoints:
      "GET /api/results/runs/<run_id>/access-block-students, PATCH /api/results/term-results/<term_result_id>/access-block",
  },
};

function emptyResultsPayload(loadedSchoolId = null) {
  return {
    loadedAt: Date.now(),
    loadedSchoolId,
    isAuthenticated: false,
    authError: "",
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return emptyResultsPayload();
    }

    const state = store.getState();
    const authCtx = resolveResultsAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    return {
      loadedAt: Date.now(),
      loadedSchoolId: authCtx.targetSchoolId,
      isAuthenticated: true,
      authError: "",
    };
  } catch (error) {
    return {
      ...emptyResultsPayload(),
      authError: error?.message || "Unable to verify Results workspace access.",
    };
  }
}

function resolvePermittedTab(requestedTab, authCtx) {
  const permitted = [];
  if (authCtx.canComputeResults) {
    permitted.push("compute");
  }
  if (authCtx.canViewRuns) {
    permitted.push("runs");
  }
  if (authCtx.canManagePublishUnlock) {
    permitted.push("publish");
  }
  if (authCtx.canBlockResultAccess) {
    permitted.push("access-block");
  }

  if (permitted.length === 0) {
    return "";
  }
  if (requestedTab && permitted.includes(requestedTab)) {
    return requestedTab;
  }
  return permitted[0];
}

export default function ResultsPage() {
  const loaderData = useLoaderData() || emptyResultsPayload();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);
  const auth = useSelector(selectAuth);
  const isAuthLoading = auth?.initialLoading || auth?.status === "loading";

  const authContext = resolveResultsAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const lastLoadedSchoolRef = useRef(loaderData.loadedSchoolId ?? null);
  useEffect(() => {
    if (
      authContext.isSuperAdmin &&
      authContext.targetSchoolId !== lastLoadedSchoolRef.current
    ) {
      lastLoadedSchoolRef.current = authContext.targetSchoolId;
      revalidator.revalidate();
    }
  }, [authContext.isSuperAdmin, authContext.targetSchoolId, revalidator]);

  const requestedTab = (searchParams.get("tab") || "").trim();
  const activeTab = resolvePermittedTab(requestedTab, authContext);
  const unauthorizedRequestedTab =
    Boolean(requestedTab) &&
    RESULTS_TAB_IDS.includes(requestedTab) &&
    requestedTab !== activeTab;

  const isRouteLoading =
    isAuthLoading ||
    revalidator.state === "loading" ||
    (navigation.state === "loading" &&
      navigation.location?.pathname === "/dashboard/results");

  function handleSelectTab(tabId) {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tabId);
    if (tabId !== "runs") {
      next.delete("runId");
    }
    setSearchParams(next);
  }

  function handleOpenRun(runId) {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "runs");
    if (runId !== null && runId !== undefined) {
      next.set("runId", String(runId));
    } else {
      next.delete("runId");
    }
    setSearchParams(next);
  }

  function handleNavigateToRuns() {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "runs");
    next.delete("runId");
    setSearchParams(next);
  }

  function handleNavigateToCompute() {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "compute");
    next.delete("runId");
    setSearchParams(next);
  }

  function handleInspectInPublish(run) {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "publish");
    if (run?.id) {
      next.set("runId", String(run.id));
    } else {
      next.delete("runId");
    }
    setSearchParams(next);
  }

  if (!user && !isAuthLoading) {
    return (
      <FormError
        variant="error"
        title="Authentication required"
        message={
          loaderData.authError ||
          "Please sign in to access the Results & Computation workspace."
        }
      />
    );
  }

  const handoffRunId = (searchParams.get("runId") || "").trim();
  const activeInfo = TAB_FOUNDATION_INFO[activeTab] || null;

  return (
    <ResultsShell
      authContext={authContext}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
    >
      {loaderData.authError && (
        <FormError
          variant="error"
          title="Unable to initialize Results workspace"
          message={loaderData.authError}
        />
      )}

      {unauthorizedRequestedTab && activeInfo && (
        <FormError
          variant="warning"
          title="Section restricted"
          message={`You do not have permission for the requested tab. Showing ${activeInfo.title} instead.`}
        />
      )}

      {isRouteLoading ? (
        <section
          className={styles.foundationCard}
          aria-busy="true"
          aria-label="Loading Results workspace"
        >
          <P14 className={styles.mutedText}>
            Preparing Results &amp; Computation context...
          </P14>
        </section>
      ) : activeTab === "compute" && authContext.canComputeResults ? (
        <ComputeResultsTab
          key={`compute:${authContext.targetSchoolId ?? "none"}`}
          authContext={authContext}
          onOpenRun={handleOpenRun}
          onNavigateToRuns={handleNavigateToRuns}
        />
      ) : activeTab === "runs" && authContext.canViewRuns ? (
        <ComputationRunsTab
          key={`runs:${authContext.targetSchoolId ?? "none"}`}
          authContext={authContext}
          selectedRunId={handoffRunId}
          onSelectRunId={(nextRunId) => {
            const next = new URLSearchParams(searchParams);
            next.set("tab", "runs");
            if (nextRunId) {
              next.set("runId", String(nextRunId));
            } else {
              next.delete("runId");
            }
            setSearchParams(next);
          }}
          onInspectInPublish={handleInspectInPublish}
        />
      ) : activeTab === "publish" && authContext.canManagePublishUnlock ? (
        <PublishUnlockTab
          key={`publish:${authContext.targetSchoolId ?? "none"}`}
          authContext={authContext}
          initialRunIdFilter={handoffRunId}
          onNavigateToCompute={handleNavigateToCompute}
          onOpenRunDetails={handleOpenRun}
        />
      ) : activeTab === "access-block" && authContext.canBlockResultAccess ? (
        <ResultAccessBlockingTab
          key={`access-block:${authContext.targetSchoolId ?? "none"}`}
          authContext={authContext}
        />
      ) : (
        activeInfo && (
          <section
            role="tabpanel"
            id={`results-panel-${activeTab}`}
            aria-labelledby={`results-tab-${activeTab}`}
            className={styles.foundationCard}
          >
            <div className={styles.badgeRow}>
              <span className={styles.stageBadge}>
                <P12B className={styles.stageBadgeText}>
                  Workspace Unavailable
                </P12B>
              </span>
            </div>
            <H4B className={styles.panelTitle}>{activeInfo.title}</H4B>
            <P14 className={styles.panelBody}>{activeInfo.summary}</P14>
          </section>
        )
      )}
    </ResultsShell>
  );
}
