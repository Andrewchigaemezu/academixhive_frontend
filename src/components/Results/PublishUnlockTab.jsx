import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../../api/academicSetupApi";
import { normalizeApiError } from "../../api/apiClient";
import {
  RESULT_RUN_STATUSES,
  getComputationRun,
  listComputationRuns,
  publishComputationRun,
  unlockComputationRun,
  unpublishComputationRun,
} from "../../api/resultsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import RunStatusBadge from "./RunStatusBadge";
import UnlockRunModal from "./UnlockRunModal";
import styles from "./PublishUnlockTab.module.css";

function parsePosInt(value) {
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    !String(value).trim()
  ) {
    return null;
  }
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function formatTimestamp(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return String(isoString);
  }
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatClassLabel(schoolClass) {
  if (!schoolClass) {
    return "";
  }
  return (
    `${schoolClass.level || ""} ${schoolClass.arm || ""}`.trim() ||
    `Class #${schoolClass.id}`
  );
}

function PublishUnlockTab({
  authContext,
  initialRunIdFilter = "",
  onNavigateToCompute,
  onOpenRunDetails,
}) {
  const {
    isSuperAdmin,
    canManagePublishUnlock,
    canPublish,
    canUnpublish,
    canUnlock,
    canViewRuns,
    canComputeResults,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const schoolId = parsePosInt(targetSchoolId);
  const schoolQueryParam = isSuperAdmin ? schoolId : undefined;

  // Academic label lookups
  const [sessions, setSessions] = useState([]);
  const [termsBySession, setTermsBySession] = useState({});
  const [classesBySession, setClassesBySession] = useState({});

  // Filters (default to active runs so lifecycle controls are immediately clear)
  const [filterSessionId, setFilterSessionId] = useState("");
  const [filterTermId, setFilterTermId] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterIsActive, setFilterIsActive] = useState("true");
  const [searchQuery, setSearchQuery] = useState(
    initialRunIdFilter ? `#${initialRunIdFilter}` : ""
  );

  // Runs state
  const [runs, setRuns] = useState([]);
  const [loadingRuns, setLoadingRuns] = useState(
    Boolean(canManagePublishUnlock && schoolId)
  );
  const [runsError, setRunsError] = useState("");

  // Action state
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'publish' | 'unpublish', run }
  const [unlockTargetRun, setUnlockTargetRun] = useState(null);
  const [unlockModalError, setUnlockModalError] = useState("");
  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);

  const isMutatingRef = useRef(false);
  const runsAbortRef = useRef(null);
  const runsSeqRef = useRef(0);

  const fetchRuns = useCallback(
    async ({
      sessionId = filterSessionId,
      termId = filterTermId,
      classId = filterClassId,
      status = filterStatus,
      isActive = filterIsActive,
    } = {}) => {
      if (!canManagePublishUnlock || !schoolId) {
        return;
      }

      runsAbortRef.current?.abort();
      const controller = new AbortController();
      runsAbortRef.current = controller;
      const seq = ++runsSeqRef.current;

      setLoadingRuns(true);
      setRunsError("");

      try {
        const list = await listComputationRuns({
          schoolId: schoolQueryParam,
          academicSessionId: sessionId || undefined,
          academicTermId: termId || undefined,
          schoolClassId: classId || undefined,
          status: status || undefined,
          isActive: isActive || undefined,
          signal: controller.signal,
        });
        if (seq !== runsSeqRef.current || controller.signal.aborted) {
          return;
        }
        setRuns(Array.isArray(list) ? list : []);
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== runsSeqRef.current) {
          return;
        }
        setRuns([]);
        setRunsError(
          norm.message || "Unable to load computation runs for lifecycle controls."
        );
      } finally {
        if (seq === runsSeqRef.current && !controller.signal.aborted) {
          setLoadingRuns(false);
        }
      }
    },
    [
      canManagePublishUnlock,
      schoolId,
      schoolQueryParam,
      filterSessionId,
      filterTermId,
      filterClassId,
      filterStatus,
      filterIsActive,
    ]
  );

  useEffect(() => {
    if (!canManagePublishUnlock || !schoolId) {
      return undefined;
    }

    const setupController = new AbortController();
    const runsController = new AbortController();
    runsAbortRef.current = runsController;
    const seq = ++runsSeqRef.current;

    getAcademicSessions({
      schoolId: schoolQueryParam,
      signal: setupController.signal,
    })
      .then(async (sessionList) => {
        if (setupController.signal.aborted) {
          return;
        }
        const safeSessions = Array.isArray(sessionList) ? sessionList : [];
        setSessions(safeSessions);

        const settled = await Promise.allSettled(
          safeSessions.map(async (session) => {
            const [tRes, cRes] = await Promise.allSettled([
              getAcademicTerms(session.id, { signal: setupController.signal }),
              getAcademicClasses({
                academicSessionId: session.id,
                schoolId: schoolQueryParam,
                signal: setupController.signal,
              }),
            ]);
            return {
              sessionId: String(session.id),
              terms:
                tRes.status === "fulfilled" && Array.isArray(tRes.value)
                  ? tRes.value
                  : [],
              classes:
                cRes.status === "fulfilled" && Array.isArray(cRes.value)
                  ? cRes.value
                  : [],
            };
          })
        );

        if (setupController.signal.aborted) {
          return;
        }

        const nextTerms = {};
        const nextClasses = {};
        for (const item of settled) {
          if (item.status === "fulfilled") {
            nextTerms[item.value.sessionId] = item.value.terms;
            nextClasses[item.value.sessionId] = item.value.classes;
          }
        }
        setTermsBySession(nextTerms);
        setClassesBySession(nextClasses);
      })
      .catch(() => {
        // Non-blocking: run IDs remain actionable even if academic labels cannot load
      });

    listComputationRuns({
      schoolId: schoolQueryParam,
      isActive: "true",
      signal: runsController.signal,
    })
      .then((list) => {
        if (seq !== runsSeqRef.current || runsController.signal.aborted) {
          return;
        }
        setRuns(Array.isArray(list) ? list : []);
        setRunsError("");
      })
      .catch((error) => {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== runsSeqRef.current) {
          return;
        }
        setRuns([]);
        setRunsError(
          norm.message ||
            "Unable to load computation runs for lifecycle controls."
        );
      })
      .finally(() => {
        if (seq === runsSeqRef.current && !runsController.signal.aborted) {
          setLoadingRuns(false);
        }
      });

    return () => {
      setupController.abort();
      runsController.abort();
    };
  }, [canManagePublishUnlock, schoolId, schoolQueryParam]);

  const labelMaps = useMemo(() => {
    const sessionMap = {};
    const termMap = {};
    const classMap = {};

    for (const s of sessions) {
      sessionMap[String(s.id)] = s.name;
    }
    for (const list of Object.values(termsBySession)) {
      for (const t of list) {
        termMap[String(t.id)] = t.name;
      }
    }
    for (const list of Object.values(classesBySession)) {
      for (const c of list) {
        classMap[String(c.id)] = formatClassLabel(c);
      }
    }
    return { sessionMap, termMap, classMap };
  }, [sessions, termsBySession, classesBySession]);

  const availableTerms = filterSessionId
    ? termsBySession[String(filterSessionId)] || []
    : [];
  const availableClasses = filterSessionId
    ? classesBySession[String(filterSessionId)] || []
    : [];

  const filteredRuns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return runs;
    }
    const cleanNum = q.startsWith("#") ? q.slice(1) : q;
    return runs.filter((run) => {
      const idStr = String(run.id || "");
      const classLabel = (
        labelMaps.classMap[String(run.school_class_id)] || ""
      ).toLowerCase();
      const sessionLabel = (
        labelMaps.sessionMap[String(run.academic_session_id)] || ""
      ).toLowerCase();
      const termLabel = (
        labelMaps.termMap[String(run.academic_term_id)] || ""
      ).toLowerCase();
      const statusLabel = String(run.status || "").toLowerCase();

      return (
        idStr.includes(cleanNum) ||
        `#${idStr}`.includes(q) ||
        classLabel.includes(q) ||
        sessionLabel.includes(q) ||
        termLabel.includes(q) ||
        statusLabel.includes(q)
      );
    });
  }, [runs, searchQuery, labelMaps]);

  if (!canManagePublishUnlock) {
    return (
      <FormError
        variant="error"
        title="Permission required"
        message="You need publish_results, unpublish_results, or manage_result_computation permission to manage computation run lifecycle transitions."
      />
    );
  }

  if (!schoolId) {
    return (
      <FormError
        variant="error"
        title="School context required"
        message="Select a school workspace before managing publication or unlock states."
      />
    );
  }

  async function refreshSingleRunAndList(runId) {
    try {
      const updated = await getComputationRun(runId);
      if (updated) {
        setRuns((prev) =>
          prev.map((item) => (Number(item.id) === Number(runId) ? updated : item))
        );
      }
    } catch {
      // Fallback to refreshing full run collection below
    }
    await fetchRuns();
  }

  async function handleConfirmPublishOrUnpublish() {
    if (!confirmAction?.run || isMutatingRef.current) {
      return;
    }

    const { type, run } = confirmAction;
    isMutatingRef.current = true;
    setIsMutating(true);
    setActionError("");
    setActionFeedback(null);

    try {
      let updatedRun = null;
      if (type === "publish") {
        updatedRun = await publishComputationRun(run.id);
        setActionFeedback({
          variant: "success",
          title: `Run #${run.id} Published`,
          message: `Version v${updatedRun.computation_version} is now PUBLISHED. Public scratch-card checking and assigned teacher access are active; raw score entry remains locked.`,
        });
      } else {
        updatedRun = await unpublishComputationRun(run.id);
        setActionFeedback({
          variant: "success",
          title: `Run #${run.id} Unpublished`,
          message: `Version v${updatedRun.computation_version} returned to COMPUTED. External access has stopped, while raw score entry remains locked until unlocked separately.`,
        });
      }

      setConfirmAction(null);
      await refreshSingleRunAndList(run.id);
    } catch (error) {
      const norm = normalizeApiError(error);
      const isAmbiguous =
        norm.code === "NETWORK_ERROR" ||
        (typeof norm.status === "number" && norm.status >= 500);

      setConfirmAction(null);
      setActionError(
        isAmbiguous
          ? `${norm.message} Refreshed the computation run status so you can verify its current state before retrying.`
          : norm.message || "Unable to complete lifecycle transition."
      );
      await refreshSingleRunAndList(run.id);
    } finally {
      isMutatingRef.current = false;
      setIsMutating(false);
    }
  }

  async function handleConfirmUnlock(unlockReason) {
    if (!unlockTargetRun || isMutatingRef.current) {
      return;
    }

    const run = unlockTargetRun;
    isMutatingRef.current = true;
    setIsMutating(true);
    setUnlockModalError("");
    setActionError("");
    setActionFeedback(null);

    try {
      const updatedRun = await unlockComputationRun(run.id, {
        unlock_reason: unlockReason,
      });
      setUnlockTargetRun(null);
      setActionFeedback({
        variant: "success",
        title: `Run #${run.id} Unlocked`,
        message: `Version v${updatedRun.computation_version} is now UNLOCKED. Score entry is open for this class and term. You must recompute results in Compute Results before publishing.`,
      });
      await refreshSingleRunAndList(run.id);
    } catch (error) {
      const norm = normalizeApiError(error);
      const isAmbiguous =
        norm.code === "NETWORK_ERROR" ||
        (typeof norm.status === "number" && norm.status >= 500);

      const errMsg = isAmbiguous
        ? `${norm.message} Refreshed the computation run status so you can verify its current state before retrying.`
        : norm.message || "Unable to unlock computation run.";

      setUnlockTargetRun(null);
      setActionError(errMsg);
      await refreshSingleRunAndList(run.id);
    } finally {
      isMutatingRef.current = false;
      setIsMutating(false);
    }
  }

  function resolveRunLabels(run) {
    return {
      sessionName:
        labelMaps.sessionMap[String(run.academic_session_id)] ||
        `Session #${run.academic_session_id}`,
      termName:
        labelMaps.termMap[String(run.academic_term_id)] ||
        `Term #${run.academic_term_id}`,
      classLabel:
        labelMaps.classMap[String(run.school_class_id)] ||
        `Class #${run.school_class_id}`,
    };
  }

  return (
    <div
      role="tabpanel"
      id="results-panel-publish"
      aria-labelledby="results-tab-publish"
      className={styles.stack}
    >
      {/* Lifecycle Rules Legend */}
      <section className={styles.card} aria-labelledby="lifecycle-guide-heading">
        <div className={styles.headerRow}>
          <div className={styles.headerCopy}>
            <H4B id="lifecycle-guide-heading" className={styles.title}>
              Publish &amp; Unlock Lifecycle Controls
            </H4B>
            <P14 className={styles.subtitle}>
              Manage publication and score-lock transitions for computation runs
              in {targetSchool?.name || `School #${schoolId}`}. Only active runs
              can transition states.
            </P14>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={loadingRuns || isMutating}
            onClick={() => fetchRuns()}
            className={styles.actionBtn}
          >
            Refresh Runs
          </Button>
        </div>

        <div className={styles.rulesGrid} role="note">
          <div className={styles.ruleCard}>
            <P12B className={styles.ruleTitle}>1. Publish (COMPUTED → PUBLISHED)</P12B>
            <P12 className={styles.ruleBody}>
              Enables public scratch-card checking and assigned-teacher viewing.
              Requires <code>publish_results</code>. Raw scores stay locked.
            </P12>
          </div>
          <div className={styles.ruleCard}>
            <P12B className={styles.ruleTitle}>2. Unpublish (PUBLISHED → COMPUTED)</P12B>
            <P12 className={styles.ruleBody}>
              Withdraws external &amp; teacher access. <strong>Does NOT unlock raw score entry</strong>;
              score edits still require a separate Unlock action. Requires{" "}
              <code>unpublish_results</code>.
            </P12>
          </div>
          <div className={styles.ruleCard}>
            <P12B className={styles.ruleTitle}>3. Unlock (COMPUTED → UNLOCKED)</P12B>
            <P12 className={styles.ruleBody}>
              Reopens raw score entry. Requires <code>manage_result_computation</code>.
              Unlocked runs cannot be published until recomputed (creating a new
              version).
            </P12>
          </div>
        </div>
      </section>

      {actionFeedback?.message && (
        <FormError
          variant={actionFeedback.variant || "success"}
          title={actionFeedback.title}
          message={actionFeedback.message}
        />
      )}

      {actionError && (
        <FormError
          variant="error"
          title="Lifecycle operation failed"
          message={actionError}
        />
      )}

      {/* Filter & Actionable Runs Table */}
      <section className={styles.card} aria-labelledby="lifecycle-runs-heading">
        <div className={styles.filterGrid}>
          <div className={styles.field}>
            <label htmlFor="publish-search-input">
              <P12B className={styles.label}>Search Runs</P12B>
            </label>
            <input
              id="publish-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Run ID, class, session, term..."
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="publish-session-filter">
              <P12B className={styles.label}>Session</P12B>
            </label>
            <select
              id="publish-session-filter"
              value={filterSessionId}
              onChange={(e) => {
                const nextSess = e.target.value;
                setFilterSessionId(nextSess);
                setFilterTermId("");
                setFilterClassId("");
                fetchRuns({
                  sessionId: nextSess,
                  termId: "",
                  classId: "",
                  status: filterStatus,
                  isActive: filterIsActive,
                });
              }}
              disabled={sessions.length === 0 || isMutating}
              className={styles.select}
            >
              <option value="">All sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="publish-term-filter">
              <P12B className={styles.label}>Term</P12B>
            </label>
            <select
              id="publish-term-filter"
              value={filterTermId}
              onChange={(e) => {
                const nextTerm = e.target.value;
                setFilterTermId(nextTerm);
                fetchRuns({
                  sessionId: filterSessionId,
                  termId: nextTerm,
                  classId: filterClassId,
                  status: filterStatus,
                  isActive: filterIsActive,
                });
              }}
              disabled={!filterSessionId || availableTerms.length === 0 || isMutating}
              className={styles.select}
            >
              <option value="">
                {!filterSessionId ? "Select session first" : "All terms"}
              </option>
              {availableTerms.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="publish-class-filter">
              <P12B className={styles.label}>Class</P12B>
            </label>
            <select
              id="publish-class-filter"
              value={filterClassId}
              onChange={(e) => {
                const nextClass = e.target.value;
                setFilterClassId(nextClass);
                fetchRuns({
                  sessionId: filterSessionId,
                  termId: filterTermId,
                  classId: nextClass,
                  status: filterStatus,
                  isActive: filterIsActive,
                });
              }}
              disabled={!filterSessionId || availableClasses.length === 0 || isMutating}
              className={styles.select}
            >
              <option value="">
                {!filterSessionId ? "Select session first" : "All classes"}
              </option>
              {availableClasses.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {formatClassLabel(c)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="publish-status-filter">
              <P12B className={styles.label}>Status</P12B>
            </label>
            <select
              id="publish-status-filter"
              value={filterStatus}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setFilterStatus(nextStatus);
                fetchRuns({
                  sessionId: filterSessionId,
                  termId: filterTermId,
                  classId: filterClassId,
                  status: nextStatus,
                  isActive: filterIsActive,
                });
              }}
              disabled={isMutating}
              className={styles.select}
            >
              <option value="">All statuses</option>
              {Object.values(RESULT_RUN_STATUSES).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="publish-active-filter">
              <P12B className={styles.label}>Run Scope</P12B>
            </label>
            <select
              id="publish-active-filter"
              value={filterIsActive}
              onChange={(e) => {
                const nextActive = e.target.value;
                setFilterIsActive(nextActive);
                fetchRuns({
                  sessionId: filterSessionId,
                  termId: filterTermId,
                  classId: filterClassId,
                  status: filterStatus,
                  isActive: nextActive,
                });
              }}
              disabled={isMutating}
              className={styles.select}
            >
              <option value="true">Active Runs Only</option>
              <option value="">Active &amp; Historical</option>
            </select>
          </div>
        </div>

        <H4B id="lifecycle-runs-heading" className={styles.srOnly}>
          Computation runs lifecycle table
        </H4B>

        {loadingRuns ? (
          <div className={styles.stateBox} aria-busy="true">
            <P14 className={styles.mutedText}>
              Loading computation runs...
            </P14>
          </div>
        ) : runsError ? (
          <div className={styles.errorWithAction}>
            <FormError
              variant="error"
              title="Unable to load computation runs"
              message={runsError}
            />
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => fetchRuns()}
                className={styles.actionBtn}
              >
                Retry
              </Button>
            </div>
          </div>
        ) : filteredRuns.length === 0 ? (
          <div className={styles.stateBox}>
            <P14B className={styles.emptyTitle}>
              No matching computation runs found
            </P14B>
            <P12 className={styles.mutedText}>
              Adjust the filters above or compute a class result first.
            </P12>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Class &amp; Scope</th>
                  <th>Current Status</th>
                  <th>Lifecycle History</th>
                  <th>Lifecycle Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRuns.map((run) => {
                  const labels = resolveRunLabels(run);
                  const isActiveComputed =
                    run.is_active && run.status === RESULT_RUN_STATUSES.COMPUTED;
                  const isActivePublished =
                    run.is_active && run.status === RESULT_RUN_STATUSES.PUBLISHED;
                  const isActiveUnlocked =
                    run.is_active && run.status === RESULT_RUN_STATUSES.UNLOCKED;

                  return (
                    <tr key={run.id}>
                      <td>
                        <P14B className={styles.primaryCell}>
                          #{run.id} (v{run.computation_version})
                        </P14B>
                        <P12 className={styles.subCell}>
                          {run.student_count} students • Divisor {run.divisor}
                        </P12>
                        {canViewRuns && (
                          <button
                            type="button"
                            onClick={() => onOpenRunDetails?.(run.id)}
                            className={styles.inlineLinkBtn}
                          >
                            Inspect Results
                          </button>
                        )}
                      </td>

                      <td>
                        <P14B className={styles.primaryCell}>
                          {labels.classLabel}
                        </P14B>
                        <P12 className={styles.subCell}>
                          {labels.termName} • {labels.sessionName}
                        </P12>
                      </td>

                      <td>
                        <RunStatusBadge
                          status={run.status}
                          isActive={run.is_active}
                          showDescription
                          compact
                        />
                      </td>

                      <td>
                        <P12 className={styles.subCell}>
                          Computed: {formatTimestamp(run.created_at)}
                        </P12>
                        {run.published_at && (
                          <P12 className={styles.subCell}>
                            Last Published: {formatTimestamp(run.published_at)}
                            {run.published_by_name
                              ? ` (${run.published_by_name})`
                              : ""}
                          </P12>
                        )}
                        {run.unlocked_at && (
                          <P12 className={styles.subCell}>
                            Unlocked: {formatTimestamp(run.unlocked_at)}
                            {run.unlock_reason
                              ? ` — "${run.unlock_reason}"`
                              : ""}
                          </P12>
                        )}
                      </td>

                      <td>
                        {!run.is_active ||
                        run.status === RESULT_RUN_STATUSES.SUPERSEDED ? (
                          <P12 className={styles.lockedNote}>
                            Historical snapshot — transitions disabled
                          </P12>
                        ) : isActiveComputed ? (
                          <div className={styles.actionGroup}>
                            {canPublish && (
                              <Button
                                type="button"
                                variant="primary"
                                disabled={isMutating}
                                onClick={() =>
                                  setConfirmAction({ type: "publish", run })
                                }
                                className={styles.rowBtn}
                              >
                                Publish
                              </Button>
                            )}
                            {canUnlock && (
                              <Button
                                type="button"
                                variant="secondary"
                                disabled={isMutating}
                                onClick={() => {
                                  setUnlockModalError("");
                                  setUnlockTargetRun(run);
                                }}
                                className={styles.rowBtn}
                              >
                                Unlock
                              </Button>
                            )}
                            {!canPublish && !canUnlock && (
                              <P12 className={styles.lockedNote}>
                                No permitted action for COMPUTED state
                              </P12>
                            )}
                          </div>
                        ) : isActivePublished ? (
                          <div className={styles.actionGroup}>
                            {canUnpublish && (
                              <Button
                                type="button"
                                variant="secondary"
                                disabled={isMutating}
                                onClick={() =>
                                  setConfirmAction({ type: "unpublish", run })
                                }
                                className={styles.rowBtn}
                              >
                                Unpublish
                              </Button>
                            )}
                            <P12 className={styles.lockedNote}>
                              Unpublish before unlocking score entry
                            </P12>
                          </div>
                        ) : isActiveUnlocked ? (
                          <div className={styles.actionGroup}>
                            {canComputeResults && (
                              <Button
                                type="button"
                                variant="primary"
                                disabled={isMutating}
                                onClick={() => onNavigateToCompute?.()}
                                className={styles.rowBtn}
                              >
                                Go to Compute Results
                              </Button>
                            )}
                            <P12 className={styles.lockedNote}>
                              Recomputation required before publishing
                            </P12>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Publish / Unpublish Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "publish"
            ? "Confirm Result Publication"
            : "Confirm Unpublish Results"
        }
        message={
          confirmAction?.run
            ? (() => {
                const r = confirmAction.run;
                const labels = resolveRunLabels(r);
                const scopeText = `${targetSchool?.name || `School #${r.school_id}`} — ${labels.classLabel}, ${labels.termName}, ${labels.sessionName} (Run #${r.id}, Version v${r.computation_version}, Current Status: ${r.status}).`;
                if (confirmAction.type === "publish") {
                  return `${scopeText} Publishing makes these results immediately available for public scratch-card result checking and assigned-teacher viewing. Raw score entry remains locked.`;
                }
                return `${scopeText} Unpublishing immediately withdraws public scratch-card checking and assigned-teacher access. Important: Raw score entry remains LOCKED (status becomes COMPUTED); you must separately Unlock if score adjustments are needed.`;
              })()
            : ""
        }
        confirmLabel={
          confirmAction?.type === "publish"
            ? "Confirm & Publish"
            : "Confirm & Unpublish"
        }
        cancelLabel="Cancel"
        confirmVariant={confirmAction?.type === "unpublish" ? "danger" : "primary"}
        isSubmitting={isMutating}
        loadingText={
          confirmAction?.type === "publish"
            ? "Publishing..."
            : "Unpublishing..."
        }
        onConfirm={handleConfirmPublishOrUnpublish}
        onCancel={() => {
          if (!isMutating) {
            setConfirmAction(null);
          }
        }}
      />

      {/* Unlock Confirmation Modal with Optional Reason */}
      <UnlockRunModal
        key={unlockTargetRun?.id ?? "none"}
        isOpen={Boolean(unlockTargetRun)}
        run={unlockTargetRun}
        schoolName={targetSchool?.name}
        sessionName={
          unlockTargetRun ? resolveRunLabels(unlockTargetRun).sessionName : ""
        }
        termName={
          unlockTargetRun ? resolveRunLabels(unlockTargetRun).termName : ""
        }
        classLabel={
          unlockTargetRun ? resolveRunLabels(unlockTargetRun).classLabel : ""
        }
        isSubmitting={isMutating}
        error={unlockModalError}
        onConfirm={handleConfirmUnlock}
        onCancel={() => {
          if (!isMutating) {
            setUnlockTargetRun(null);
          }
        }}
      />
    </div>
  );
}

export default PublishUnlockTab;
