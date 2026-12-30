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
  getComputationRunResults,
  listComputationRuns,
} from "../../api/resultsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import RunResultsPanel from "./RunResultsPanel";
import RunStatusBadge from "./RunStatusBadge";
import styles from "./ComputationRunsTab.module.css";

const RUNS_PER_PAGE = 10;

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

function ComputationRunsTab({
  authContext,
  selectedRunId = "",
  onSelectRunId,
  onInspectInPublish,
}) {
  const {
    isSuperAdmin,
    canViewRuns,
    canManagePublishUnlock,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const schoolId = parsePosInt(targetSchoolId);
  const schoolQueryParam = isSuperAdmin ? schoolId : undefined;
  const activeRunId = parsePosInt(selectedRunId);

  // Academic label lookups
  const [sessions, setSessions] = useState([]);
  const [termsBySession, setTermsBySession] = useState({});
  const [classesBySession, setClassesBySession] = useState({});
  const [setupWarning, setSetupWarning] = useState("");

  // Filters (applied cleanly to GET /api/results/runs)
  const [filterSessionId, setFilterSessionId] = useState("");
  const [filterTermId, setFilterTermId] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterIsActive, setFilterIsActive] = useState("");

  // Runs collection state
  const [runs, setRuns] = useState([]);
  const [loadingRuns, setLoadingRuns] = useState(
    Boolean(canViewRuns && schoolId && !activeRunId)
  );
  const [runsError, setRunsError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Run details + student results state
  const [runDetail, setRunDetail] = useState(null);
  const [studentResults, setStudentResults] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(
    Boolean(canViewRuns && schoolId && activeRunId)
  );
  const [detailError, setDetailError] = useState("");
  const [detailErrorInfo, setDetailErrorInfo] = useState(null);

  const runsAbortRef = useRef(null);
  const detailAbortRef = useRef(null);
  const runsSeqRef = useRef(0);
  const detailSeqRef = useRef(0);

  const fetchRuns = useCallback(
    async ({
      sessionId = "",
      termId = "",
      classId = "",
      status = "",
      isActive = "",
    } = {}) => {
      if (!canViewRuns || !schoolId) {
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
          norm.message || "Unable to load computation runs for this school."
        );
      } finally {
        if (seq === runsSeqRef.current && !controller.signal.aborted) {
          setLoadingRuns(false);
        }
      }
    },
    [canViewRuns, schoolId, schoolQueryParam]
  );

  const fetchRunDetail = useCallback(
    async (runIdToLoad) => {
      const validId = parsePosInt(runIdToLoad);
      if (!canViewRuns || !schoolId || !validId) {
        return;
      }

      detailAbortRef.current?.abort();
      const controller = new AbortController();
      detailAbortRef.current = controller;
      const seq = ++detailSeqRef.current;

      setLoadingDetail(true);
      setDetailError("");
      setDetailErrorInfo(null);

      try {
        const [metaRes, resultsRes] = await Promise.allSettled([
          getComputationRun(validId, { signal: controller.signal }),
          getComputationRunResults(validId, { signal: controller.signal }),
        ]);

        if (seq !== detailSeqRef.current || controller.signal.aborted) {
          return;
        }

        const runMeta = metaRes.status === "fulfilled" ? metaRes.value : null;
        if (resultsRes.status === "fulfilled") {
          const resultsPayload = resultsRes.value;
          setRunDetail(runMeta || resultsPayload?.run || null);
          setStudentResults(
            Array.isArray(resultsPayload?.results) ? resultsPayload.results : []
          );
          setDetailError("");
          setDetailErrorInfo(null);
        } else {
          const norm = normalizeApiError(resultsRes.reason);
          if (norm.isCanceled) {
            return;
          }
          setRunDetail(runMeta);
          setStudentResults([]);
          setDetailError(
            norm.message || "Unable to load computation run details and results."
          );
          setDetailErrorInfo(norm);
        }
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== detailSeqRef.current) {
          return;
        }
        setRunDetail(null);
        setStudentResults([]);
        setDetailError(
          norm.message || "Unable to load computation run details and results."
        );
        setDetailErrorInfo(norm);
      } finally {
        if (seq === detailSeqRef.current && !controller.signal.aborted) {
          setLoadingDetail(false);
        }
      }
    },
    [canViewRuns, schoolId]
  );

  // Initial load: Academic lookup metadata + Runs list
  useEffect(() => {
    if (!canViewRuns || !schoolId) {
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
        setSetupWarning("");
      })
      .catch((error) => {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || setupController.signal.aborted) {
          return;
        }
        setSetupWarning(
          "Academic session/class labels could not be loaded; displaying numeric IDs where names are unavailable."
        );
      });

    listComputationRuns({
      schoolId: schoolQueryParam,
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
          norm.message || "Unable to load computation runs for this school."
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
      detailAbortRef.current?.abort();
    };
  }, [canViewRuns, schoolId, schoolQueryParam]);

  // Fetch run details whenever activeRunId changes cleanly
  useEffect(() => {
    if (!canViewRuns || !schoolId || !activeRunId) {
      return undefined;
    }

    const controller = new AbortController();
    detailAbortRef.current = controller;
    const seq = ++detailSeqRef.current;

    Promise.allSettled([
      getComputationRun(activeRunId, { signal: controller.signal }),
      getComputationRunResults(activeRunId, { signal: controller.signal }),
    ])
      .then(([metaRes, resultsRes]) => {
        if (seq !== detailSeqRef.current || controller.signal.aborted) {
          return;
        }
        const runMeta = metaRes.status === "fulfilled" ? metaRes.value : null;
        if (resultsRes.status === "fulfilled") {
          const resultsPayload = resultsRes.value;
          setRunDetail(runMeta || resultsPayload?.run || null);
          setStudentResults(
            Array.isArray(resultsPayload?.results) ? resultsPayload.results : []
          );
          setDetailError("");
          setDetailErrorInfo(null);
          return;
        }
        const norm = normalizeApiError(resultsRes.reason);
        if (norm.isCanceled) {
          return;
        }
        setRunDetail(runMeta);
        setStudentResults([]);
        setDetailError(
          norm.message || "Unable to load computation run details and results."
        );
        setDetailErrorInfo(norm);
      })
      .finally(() => {
        if (seq === detailSeqRef.current && !controller.signal.aborted) {
          setLoadingDetail(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [canViewRuns, schoolId, activeRunId]);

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
    const cleanNumQuery = q.startsWith("#") ? q.slice(1) : q;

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
      const computedBy = String(run.computed_by_name || "").toLowerCase();

      return (
        idStr.includes(cleanNumQuery) ||
        `#${idStr}`.includes(q) ||
        classLabel.includes(q) ||
        sessionLabel.includes(q) ||
        termLabel.includes(q) ||
        statusLabel.includes(q) ||
        computedBy.includes(q)
      );
    });
  }, [runs, searchQuery, labelMaps]);

  const totalPages = Math.max(1, Math.ceil(filteredRuns.length / RUNS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRuns = useMemo(() => {
    const start = (safePage - 1) * RUNS_PER_PAGE;
    return filteredRuns.slice(start, start + RUNS_PER_PAGE);
  }, [filteredRuns, safePage]);

  if (!canViewRuns) {
    return (
      <FormError
        variant="error"
        title="Permission required"
        message="You do not hold view_results permission to inspect computation runs."
      />
    );
  }

  if (!schoolId) {
    return (
      <FormError
        variant="error"
        title="School context required"
        message="Select a school workspace before viewing computation runs."
      />
    );
  }

  function handleFilterSessionChange(event) {
    const nextSession = event.target.value;
    setFilterSessionId(nextSession);
    setFilterTermId("");
    setFilterClassId("");
    setCurrentPage(1);
    fetchRuns({
      sessionId: nextSession,
      termId: "",
      classId: "",
      status: filterStatus,
      isActive: filterIsActive,
    });
  }

  function handleFilterTermChange(event) {
    const nextTerm = event.target.value;
    setFilterTermId(nextTerm);
    setCurrentPage(1);
    fetchRuns({
      sessionId: filterSessionId,
      termId: nextTerm,
      classId: filterClassId,
      status: filterStatus,
      isActive: filterIsActive,
    });
  }

  function handleFilterClassChange(event) {
    const nextClass = event.target.value;
    setFilterClassId(nextClass);
    setCurrentPage(1);
    fetchRuns({
      sessionId: filterSessionId,
      termId: filterTermId,
      classId: nextClass,
      status: filterStatus,
      isActive: filterIsActive,
    });
  }

  function handleFilterStatusChange(event) {
    const nextStatus = event.target.value;
    setFilterStatus(nextStatus);
    setCurrentPage(1);
    fetchRuns({
      sessionId: filterSessionId,
      termId: filterTermId,
      classId: filterClassId,
      status: nextStatus,
      isActive: filterIsActive,
    });
  }

  function handleFilterActiveChange(event) {
    const nextActive = event.target.value;
    setFilterIsActive(nextActive);
    setCurrentPage(1);
    fetchRuns({
      sessionId: filterSessionId,
      termId: filterTermId,
      classId: filterClassId,
      status: filterStatus,
      isActive: nextActive,
    });
  }

  function handleClearFilters() {
    setFilterSessionId("");
    setFilterTermId("");
    setFilterClassId("");
    setFilterStatus("");
    setFilterIsActive("");
    setSearchQuery("");
    setCurrentPage(1);
    fetchRuns({});
  }

  function handleOpenRun(runId) {
    setRunDetail(null);
    setStudentResults([]);
    setDetailError("");
    setDetailErrorInfo(null);
    setLoadingDetail(true);
    onSelectRunId?.(String(runId));
  }

  function handleCloseRunDetail() {
    detailAbortRef.current?.abort();
    setRunDetail(null);
    setStudentResults([]);
    setDetailError("");
    setDetailErrorInfo(null);
    setLoadingDetail(false);
    onSelectRunId?.("");
    fetchRuns({
      sessionId: filterSessionId,
      termId: filterTermId,
      classId: filterClassId,
      status: filterStatus,
      isActive: filterIsActive,
    });
  }

  const hasActiveFilters = Boolean(
    filterSessionId ||
      filterTermId ||
      filterClassId ||
      filterStatus ||
      filterIsActive ||
      searchQuery.trim()
  );

  if (activeRunId) {
    const metaRun =
      runDetail || runs.find((r) => Number(r.id) === Number(activeRunId)) || null;
    return (
      <div
        role="tabpanel"
        id="results-panel-runs"
        aria-labelledby="results-tab-runs"
      >
        <RunResultsPanel
          key={activeRunId}
          run={runDetail}
          results={studentResults}
          schoolName={targetSchool?.name}
          sessionLabel={
            metaRun
              ? labelMaps.sessionMap[String(metaRun.academic_session_id)] || ""
              : ""
          }
          termLabel={
            metaRun
              ? labelMaps.termMap[String(metaRun.academic_term_id)] || ""
              : ""
          }
          classLabel={
            metaRun
              ? labelMaps.classMap[String(metaRun.school_class_id)] || ""
              : ""
          }
          isLoading={loadingDetail}
          error={detailError}
          errorInfo={detailErrorInfo}
          onBack={handleCloseRunDetail}
          onRetry={() => fetchRunDetail(activeRunId)}
        />
      </div>
    );
  }

  return (
    <div
      role="tabpanel"
      id="results-panel-runs"
      aria-labelledby="results-tab-runs"
      className={styles.stack}
    >
      {/* Header & Filters */}
      <section className={styles.card} aria-labelledby="runs-list-heading">
        <div className={styles.headerRow}>
          <div className={styles.headerCopy}>
            <H4B id="runs-list-heading" className={styles.title}>
              Computation Runs
            </H4B>
            <P14 className={styles.subtitle}>
              Inspect active and historical result computation runs for{" "}
              {targetSchool?.name || `School #${schoolId}`}. Filter by session,
              term, class, status, or active state and open any run to inspect
              student and subject results.
            </P14>
          </div>

          <div className={styles.headerActions}>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="secondary"
                disabled={loadingRuns}
                onClick={handleClearFilters}
                className={styles.actionBtn}
              >
                Clear Filters
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={loadingRuns}
              onClick={() =>
                fetchRuns({
                  sessionId: filterSessionId,
                  termId: filterTermId,
                  classId: filterClassId,
                  status: filterStatus,
                  isActive: filterIsActive,
                })
              }
              className={styles.actionBtn}
            >
              Refresh Runs
            </Button>
          </div>
        </div>

        {setupWarning && (
          <FormError variant="warning" message={setupWarning} />
        )}

        <div className={styles.filterGrid}>
          <div className={styles.field}>
            <label htmlFor="runs-search-input">
              <P12B className={styles.label}>Search Runs (Local)</P12B>
            </label>
            <input
              id="runs-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Run ID, class, session, term, status..."
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="runs-session-filter">
              <P12B className={styles.label}>Session</P12B>
            </label>
            <select
              id="runs-session-filter"
              value={filterSessionId}
              onChange={handleFilterSessionChange}
              disabled={sessions.length === 0}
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
            <label htmlFor="runs-term-filter">
              <P12B className={styles.label}>Term</P12B>
            </label>
            <select
              id="runs-term-filter"
              value={filterTermId}
              onChange={handleFilterTermChange}
              disabled={!filterSessionId || availableTerms.length === 0}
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
            <label htmlFor="runs-class-filter">
              <P12B className={styles.label}>Class</P12B>
            </label>
            <select
              id="runs-class-filter"
              value={filterClassId}
              onChange={handleFilterClassChange}
              disabled={!filterSessionId || availableClasses.length === 0}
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
            <label htmlFor="runs-status-filter">
              <P12B className={styles.label}>Status</P12B>
            </label>
            <select
              id="runs-status-filter"
              value={filterStatus}
              onChange={handleFilterStatusChange}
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
            <label htmlFor="runs-active-filter">
              <P12B className={styles.label}>Run State</P12B>
            </label>
            <select
              id="runs-active-filter"
              value={filterIsActive}
              onChange={handleFilterActiveChange}
              className={styles.select}
            >
              <option value="">Active &amp; Historical</option>
              <option value="true">Active Only</option>
              <option value="false">Historical (Inactive) Only</option>
            </select>
          </div>
        </div>

        {/* Runs Table / States */}
        {loadingRuns ? (
          <div className={styles.stateBox} aria-busy="true">
            <P14 className={styles.mutedText}>Loading computation runs...</P14>
          </div>
        ) : runsError ? (
          <div className={styles.errorWithAction}>
            <FormError
              variant="error"
              title="Failed to load computation runs"
              message={runsError}
            />
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  fetchRuns({
                    sessionId: filterSessionId,
                    termId: filterTermId,
                    classId: filterClassId,
                    status: filterStatus,
                    isActive: filterIsActive,
                  })
                }
                className={styles.actionBtn}
              >
                Retry Loading Runs
              </Button>
            </div>
          </div>
        ) : runs.length === 0 ? (
          <div className={styles.stateBox}>
            <P14B className={styles.emptyTitle}>
              {hasActiveFilters
                ? "No computation runs match the selected filters"
                : "No computation runs available yet"}
            </P14B>
            <P12 className={styles.mutedText}>
              {hasActiveFilters
                ? "Adjust your session, term, class, status, or active filters to see other runs."
                : "Run your first term computation from the Compute Results tab."}
            </P12>
          </div>
        ) : filteredRuns.length === 0 ? (
          <div className={styles.stateBox}>
            <P14B className={styles.emptyTitle}>
              No runs match &ldquo;{searchQuery.trim()}&rdquo;
            </P14B>
            <P12 className={styles.mutedText}>
              Clear the search query to view the {runs.length} matching runs
              returned by the server.
            </P12>
          </div>
        ) : (
          <>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Class</th>
                    <th>Session &amp; Term</th>
                    <th>Status</th>
                    <th>Scope Stats</th>
                    <th>Computed</th>
                    <th>Published</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRuns.map((run) => {
                    const clsLabel =
                      labelMaps.classMap[String(run.school_class_id)] ||
                      `Class #${run.school_class_id}`;
                    const sessLabel =
                      labelMaps.sessionMap[String(run.academic_session_id)] ||
                      `Session #${run.academic_session_id}`;
                    const trmLabel =
                      labelMaps.termMap[String(run.academic_term_id)] ||
                      `Term #${run.academic_term_id}`;

                    return (
                      <tr key={run.id}>
                        <td>
                          <P14B className={styles.primaryCell}>
                            #{run.id}
                          </P14B>
                          <P12 className={styles.subCell}>
                            Version v{run.computation_version}
                          </P12>
                        </td>
                        <td>
                          <P14B className={styles.primaryCell}>{clsLabel}</P14B>
                        </td>
                        <td>
                          <P14B className={styles.primaryCell}>{trmLabel}</P14B>
                          <P12 className={styles.subCell}>{sessLabel}</P12>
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
                            {run.student_count} students • Divisor {run.divisor}
                          </P12>
                        </td>
                        <td>
                          <P12 className={styles.primaryDate}>
                            {formatTimestamp(run.created_at)}
                          </P12>
                          <P12 className={styles.subCell}>
                            {run.computed_by_name || "Unknown Staff"}
                          </P12>
                        </td>
                        <td>
                          {run.published_at ? (
                            <>
                              <P12 className={styles.primaryDate}>
                                {formatTimestamp(run.published_at)}
                              </P12>
                              <P12 className={styles.subCell}>
                                {run.published_by_name || "Staff"}
                              </P12>
                            </>
                          ) : (
                            <P12 className={styles.subCell}>Not published</P12>
                          )}
                        </td>
                        <td>
                          <div className={styles.rowActions}>
                            <Button
                              type="button"
                              variant="primary"
                              onClick={() => handleOpenRun(run.id)}
                              className={styles.rowBtn}
                            >
                              Inspect Results
                            </Button>
                            {canManagePublishUnlock && run.is_active && (
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={() => onInspectInPublish?.(run)}
                                className={styles.rowBtn}
                              >
                                Lifecycle
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={styles.paginationRow}>
              <P12 className={styles.mutedText}>
                Showing {(safePage - 1) * RUNS_PER_PAGE + 1}–
                {Math.min(safePage * RUNS_PER_PAGE, filteredRuns.length)} of{" "}
                {filteredRuns.length} runs (client-side pagination)
              </P12>
              {totalPages > 1 && (
                <div className={styles.paginationBtns}>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className={styles.pageBtn}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className={styles.pageBtn}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default ComputationRunsTab;
