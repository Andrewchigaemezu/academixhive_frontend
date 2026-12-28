import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../../api/academicSetupApi";
import { normalizeApiError } from "../../api/apiClient";
import {
  getComputationRunResults,
  listComputationRuns,
  setTermResultAccessBlock,
} from "../../api/resultsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import RunStatusBadge from "./RunStatusBadge";
import styles from "./ResultAccessBlockingTab.module.css";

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

function formatClassLabel(schoolClass) {
  if (!schoolClass) {
    return "";
  }
  return (
    `${schoolClass.level || ""} ${schoolClass.arm || ""}`.trim() ||
    `Class #${schoolClass.id}`
  );
}

function resolveStudentDisplayName(row) {
  if (typeof row?.full_name === "string" && row.full_name.trim()) {
    return row.full_name.trim();
  }
  const parts = [row?.surname, row?.first_name, row?.other_name]
    .filter((p) => typeof p === "string" && p.trim())
    .map((p) => p.trim());
  if (parts.length > 0) {
    return parts.join(" ");
  }
  return "Student name unavailable";
}

function ResultAccessBlockingTab({ authContext }) {
  const { isSuperAdmin, canBlockResultAccess, targetSchool, targetSchoolId } =
    authContext;

  const schoolId = parsePosInt(targetSchoolId);
  const schoolQueryParam = isSuperAdmin ? schoolId : undefined;

  // Academic selectors
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(
    Boolean(canBlockResultAccess && schoolId)
  );
  const [sessionsError, setSessionsError] = useState("");

  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loadingDependents, setLoadingDependents] = useState(false);
  const [dependentsError, setDependentsError] = useState("");

  const [selectedTermId, setSelectedTermId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");

  // Matching runs & selected run
  const [matchingRuns, setMatchingRuns] = useState([]);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [runsError, setRunsError] = useState("");
  const [selectedRunId, setSelectedRunId] = useState("");

  // Student term results inside selected run
  const [loadedRun, setLoadedRun] = useState(null);
  const [studentResults, setStudentResults] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentsError, setStudentsError] = useState("");

  // Search & filter
  const [searchQuery, setSearchQuery] = useState("");
  const [accessFilter, setAccessFilter] = useState("all"); // all | blocked | allowed

  // Per-student block/restore confirmation & mutation
  const [confirmTarget, setConfirmTarget] = useState(null); // { row, nextBlocked }
  const [pendingTermResultId, setPendingTermResultId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);

  const pendingTermResultIdRef = useRef(null);
  const sessionsAbortRef = useRef(null);
  const dependentsAbortRef = useRef(null);
  const runsAbortRef = useRef(null);
  const studentsAbortRef = useRef(null);
  const sessionsSeqRef = useRef(0);
  const dependentsSeqRef = useRef(0);
  const runsSeqRef = useRef(0);
  const studentsSeqRef = useRef(0);

  const loadSessions = useCallback(async () => {
    if (!canBlockResultAccess || !schoolId) {
      return;
    }
    sessionsAbortRef.current?.abort();
    const controller = new AbortController();
    sessionsAbortRef.current = controller;
    const seq = ++sessionsSeqRef.current;

    setLoadingSessions(true);
    setSessionsError("");

    try {
      const list = await getAcademicSessions({
        schoolId: schoolQueryParam,
        signal: controller.signal,
      });
      if (seq !== sessionsSeqRef.current || controller.signal.aborted) {
        return;
      }
      setSessions(Array.isArray(list) ? list : []);
    } catch (error) {
      const norm = normalizeApiError(error);
      if (norm.isCanceled || seq !== sessionsSeqRef.current) {
        return;
      }
      setSessions([]);
      setSessionsError(
        norm.message || "Unable to load academic sessions for this school."
      );
    } finally {
      if (seq === sessionsSeqRef.current && !controller.signal.aborted) {
        setLoadingSessions(false);
      }
    }
  }, [canBlockResultAccess, schoolId, schoolQueryParam]);

  useEffect(() => {
    if (!canBlockResultAccess || !schoolId) {
      return undefined;
    }

    const controller = new AbortController();
    sessionsAbortRef.current = controller;
    const seq = ++sessionsSeqRef.current;

    getAcademicSessions({
      schoolId: schoolQueryParam,
      signal: controller.signal,
    })
      .then((list) => {
        if (seq !== sessionsSeqRef.current || controller.signal.aborted) {
          return;
        }
        setSessions(Array.isArray(list) ? list : []);
        setSessionsError("");
      })
      .catch((error) => {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== sessionsSeqRef.current) {
          return;
        }
        setSessions([]);
        setSessionsError(
          norm.message || "Unable to load academic sessions for this school."
        );
      })
      .finally(() => {
        if (seq === sessionsSeqRef.current && !controller.signal.aborted) {
          setLoadingSessions(false);
        }
      });

    return () => {
      controller.abort();
      dependentsAbortRef.current?.abort();
      runsAbortRef.current?.abort();
      studentsAbortRef.current?.abort();
    };
  }, [canBlockResultAccess, schoolId, schoolQueryParam]);

  const loadRunStudents = useCallback(
    async (runIdValue) => {
      studentsAbortRef.current?.abort();
      const validRunId = parsePosInt(runIdValue);
      if (!canBlockResultAccess || !schoolId || !validRunId) {
        setLoadedRun(null);
        setStudentResults([]);
        setStudentsError("");
        setLoadingStudents(false);
        return;
      }

      const controller = new AbortController();
      studentsAbortRef.current = controller;
      const seq = ++studentsSeqRef.current;

      setLoadingStudents(true);
      setStudentsError("");

      try {
        const payload = await getComputationRunResults(validRunId, {
          signal: controller.signal,
        });
        if (seq !== studentsSeqRef.current || controller.signal.aborted) {
          return;
        }
        setLoadedRun(payload?.run || null);
        setStudentResults(
          Array.isArray(payload?.results) ? payload.results : []
        );
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== studentsSeqRef.current) {
          return;
        }
        setLoadedRun(null);
        setStudentResults([]);
        setStudentsError(
          norm.message ||
            "Unable to load student term results for this computation run."
        );
      } finally {
        if (seq === studentsSeqRef.current && !controller.signal.aborted) {
          setLoadingStudents(false);
        }
      }
    },
    [canBlockResultAccess, schoolId]
  );

  const loadMatchingRuns = useCallback(
    async (sessionIdValue, termIdValue, classIdValue) => {
      runsAbortRef.current?.abort();
      studentsAbortRef.current?.abort();

      const validSessionId = parsePosInt(sessionIdValue);
      const validTermId = parsePosInt(termIdValue);
      const validClassId = parsePosInt(classIdValue);

      if (
        !canBlockResultAccess ||
        !schoolId ||
        !validSessionId ||
        !validTermId ||
        !validClassId
      ) {
        setMatchingRuns([]);
        setSelectedRunId("");
        setLoadedRun(null);
        setStudentResults([]);
        setRunsError("");
        setStudentsError("");
        setLoadingRuns(false);
        setLoadingStudents(false);
        return;
      }

      const controller = new AbortController();
      runsAbortRef.current = controller;
      const seq = ++runsSeqRef.current;

      setLoadingRuns(true);
      setRunsError("");
      setMatchingRuns([]);
      setSelectedRunId("");
      setLoadedRun(null);
      setStudentResults([]);
      setStudentsError("");

      try {
        const runs = await listComputationRuns({
          schoolId: schoolQueryParam,
          academicSessionId: validSessionId,
          academicTermId: validTermId,
          schoolClassId: validClassId,
          signal: controller.signal,
        });
        if (seq !== runsSeqRef.current || controller.signal.aborted) {
          return;
        }

        const safeRuns = Array.isArray(runs) ? runs : [];
        setMatchingRuns(safeRuns);

        const defaultRun =
          safeRuns.find((r) => r.is_active) || safeRuns[0] || null;
        if (defaultRun?.id) {
          const nextId = String(defaultRun.id);
          setSelectedRunId(nextId);
          loadRunStudents(nextId);
        }
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== runsSeqRef.current) {
          return;
        }
        setMatchingRuns([]);
        setRunsError(
          norm.message ||
            "Unable to load computation runs for the selected class and term."
        );
      } finally {
        if (seq === runsSeqRef.current && !controller.signal.aborted) {
          setLoadingRuns(false);
        }
      }
    },
    [canBlockResultAccess, schoolId, schoolQueryParam, loadRunStudents]
  );

  const loadDependents = useCallback(
    async (sessionIdValue) => {
      dependentsAbortRef.current?.abort();
      runsAbortRef.current?.abort();
      studentsAbortRef.current?.abort();

      const validSessionId = parsePosInt(sessionIdValue);
      if (!canBlockResultAccess || !schoolId || !validSessionId) {
        setLoadingDependents(false);
        return;
      }

      const controller = new AbortController();
      dependentsAbortRef.current = controller;
      const seq = ++dependentsSeqRef.current;

      setLoadingDependents(true);
      setDependentsError("");

      try {
        const [termsList, classesList] = await Promise.all([
          getAcademicTerms(validSessionId, { signal: controller.signal }),
          getAcademicClasses({
            academicSessionId: validSessionId,
            schoolId: schoolQueryParam,
            signal: controller.signal,
          }),
        ]);
        if (seq !== dependentsSeqRef.current || controller.signal.aborted) {
          return;
        }
        setTerms(Array.isArray(termsList) ? termsList : []);
        setClasses(Array.isArray(classesList) ? classesList : []);
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== dependentsSeqRef.current) {
          return;
        }
        setTerms([]);
        setClasses([]);
        setDependentsError(
          norm.message ||
            "Unable to load terms and classes for the selected academic session."
        );
      } finally {
        if (seq === dependentsSeqRef.current && !controller.signal.aborted) {
          setLoadingDependents(false);
        }
      }
    },
    [canBlockResultAccess, schoolId, schoolQueryParam]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentResults.filter((row) => {
      if (accessFilter === "blocked" && !row.is_access_blocked) {
        return false;
      }
      if (accessFilter === "allowed" && row.is_access_blocked) {
        return false;
      }
      if (!q) {
        return true;
      }
      const name = resolveStudentDisplayName(row).toLowerCase();
      const reg = String(row.registration_number || "").toLowerCase();
      return name.includes(q) || reg.includes(q);
    });
  }, [studentResults, searchQuery, accessFilter]);

  const counts = useMemo(() => {
    let blocked = 0;
    for (const row of studentResults) {
      if (row.is_access_blocked) {
        blocked += 1;
      }
    }
    return {
      total: studentResults.length,
      blocked,
      allowed: studentResults.length - blocked,
    };
  }, [studentResults]);

  if (!canBlockResultAccess) {
    return (
      <FormError
        variant="error"
        title="Permission required"
        message="Managing student result access requires both view_results and block_result_access permissions."
      />
    );
  }

  if (!schoolId) {
    return (
      <FormError
        variant="error"
        title="School context required"
        message="Select a school workspace before managing student result access."
      />
    );
  }

  function handleSessionChange(event) {
    const nextSession = event.target.value;
    setSelectedSessionId(nextSession);
    setSelectedTermId("");
    setSelectedClassId("");
    setTerms([]);
    setClasses([]);
    setDependentsError("");
    setMatchingRuns([]);
    setSelectedRunId("");
    setLoadedRun(null);
    setStudentResults([]);
    setRunsError("");
    setStudentsError("");
    setActionError("");
    setActionFeedback(null);
    loadDependents(nextSession);
  }

  function handleTermChange(event) {
    const nextTerm = event.target.value;
    setSelectedTermId(nextTerm);
    setActionError("");
    setActionFeedback(null);
    loadMatchingRuns(selectedSessionId, nextTerm, selectedClassId);
  }

  function handleClassChange(event) {
    const nextClass = event.target.value;
    setSelectedClassId(nextClass);
    setActionError("");
    setActionFeedback(null);
    loadMatchingRuns(selectedSessionId, selectedTermId, nextClass);
  }

  function handleRunChange(event) {
    const nextRunId = event.target.value;
    setSelectedRunId(nextRunId);
    setActionError("");
    setActionFeedback(null);
    loadRunStudents(nextRunId);
  }

  async function handleConfirmAccessChange() {
    if (!confirmTarget?.row || pendingTermResultIdRef.current !== null) {
      return;
    }

    const { row, nextBlocked } = confirmTarget;
    const termResultId = row.id;
    pendingTermResultIdRef.current = termResultId;
    setPendingTermResultId(termResultId);
    setActionError("");
    setActionFeedback(null);

    try {
      const updated = await setTermResultAccessBlock(
        termResultId,
        Boolean(nextBlocked)
      );

      setStudentResults((prev) =>
        prev.map((item) =>
          Number(item.id) === Number(termResultId)
            ? { ...item, is_access_blocked: Boolean(updated.is_access_blocked) }
            : item
        )
      );

      const studentLabel = resolveStudentDisplayName(row);
      setConfirmTarget(null);
      setActionFeedback({
        variant: "success",
        title: updated.is_access_blocked
          ? "Public Result Access Blocked"
          : "Public Result Access Restored",
        message: updated.is_access_blocked
          ? `Public scratch-card checking and PDF download are now blocked for ${studentLabel} (${row.registration_number || "Student"}).`
          : `Public scratch-card checking and PDF download are now restored for ${studentLabel} (${row.registration_number || "Student"}).`,
      });
    } catch (error) {
      const norm = normalizeApiError(error);
      setConfirmTarget(null);
      setActionError(
        norm.message || "Unable to update student result access status."
      );
    } finally {
      pendingTermResultIdRef.current = null;
      setPendingTermResultId(null);
    }
  }

  const selectedSessionObj =
    sessions.find((s) => String(s.id) === String(selectedSessionId)) || null;
  const selectedTermObj =
    terms.find((t) => String(t.id) === String(selectedTermId)) || null;
  const selectedClassObj =
    classes.find((c) => String(c.id) === String(selectedClassId)) || null;
  const selectedRunObj =
    loadedRun ||
    matchingRuns.find((r) => String(r.id) === String(selectedRunId)) ||
    null;

  return (
    <div
      role="tabpanel"
      id="results-panel-access-block"
      aria-labelledby="results-tab-access-block"
      className={styles.stack}
    >
      {/* Scope & Behavior Notice */}
      <section className={styles.card} aria-labelledby="access-block-heading">
        <div className={styles.headerRow}>
          <div className={styles.headerCopy}>
            <H4B id="access-block-heading" className={styles.title}>
              Result Access Blocking (Per Student)
            </H4B>
            <P14 className={styles.subtitle}>
              Withhold or restore public scratch-card result checking and PDF
              downloads for individual computed student term results in{" "}
              {targetSchool?.name || `School #${schoolId}`}.
            </P14>
          </div>
        </div>

        <div className={styles.noticeBox} role="note">
          <P12B className={styles.noticeTitle}>Access-Blocking Rules</P12B>
          <P12 className={styles.noticeBody}>
            Blocking applies to an individual computed{" "}
            <code>StudentTermResult</code> record. It{" "}
            <strong>blocks public scratch-card checking and PDF download</strong>{" "}
            only—it does not block internal school result viewing, Master
            Sheets, Broadsheets, computation, or publication. Access-block flags
            are automatically preserved if an unlocked run is recomputed.
          </P12>
        </div>

        {sessionsError && (
          <div className={styles.errorWithAction}>
            <FormError
              variant="error"
              title="Unable to load academic sessions"
              message={sessionsError}
            />
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={loadSessions}
                className={styles.inlineBtn}
              >
                Retry Loading Sessions
              </Button>
            </div>
          </div>
        )}

        {/* Step Selectors: Session -> Term -> Class -> Run */}
        <div className={styles.selectorGrid}>
          <div className={styles.field}>
            <label htmlFor="block-session-select">
              <P12B className={styles.label}>1. Academic Session</P12B>
            </label>
            <select
              id="block-session-select"
              value={selectedSessionId}
              onChange={handleSessionChange}
              disabled={
                loadingSessions || Boolean(sessionsError) || sessions.length === 0
              }
              className={styles.select}
            >
              <option value="">
                {loadingSessions
                  ? "Loading sessions..."
                  : sessions.length === 0
                    ? "No sessions available"
                    : "Select session"}
              </option>
              {sessions.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                  {s.is_active ? " (Active)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="block-term-select">
              <P12B className={styles.label}>2. Academic Term</P12B>
            </label>
            <select
              id="block-term-select"
              value={selectedTermId}
              onChange={handleTermChange}
              disabled={
                !selectedSessionId ||
                loadingDependents ||
                Boolean(dependentsError) ||
                terms.length === 0
              }
              className={styles.select}
            >
              <option value="">
                {!selectedSessionId
                  ? "Select session first"
                  : loadingDependents
                    ? "Loading terms..."
                    : terms.length === 0
                      ? "No terms available"
                      : "Select term"}
              </option>
              {terms.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                  {t.is_active ? " (Active)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="block-class-select">
              <P12B className={styles.label}>3. School Class</P12B>
            </label>
            <select
              id="block-class-select"
              value={selectedClassId}
              onChange={handleClassChange}
              disabled={
                !selectedSessionId ||
                loadingDependents ||
                Boolean(dependentsError) ||
                classes.length === 0
              }
              className={styles.select}
            >
              <option value="">
                {!selectedSessionId
                  ? "Select session first"
                  : loadingDependents
                    ? "Loading classes..."
                    : classes.length === 0
                      ? "No classes available"
                      : "Select class"}
              </option>
              {classes.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {formatClassLabel(c)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="block-run-select">
              <P12B className={styles.label}>4. Computation Run</P12B>
            </label>
            <select
              id="block-run-select"
              value={selectedRunId}
              onChange={handleRunChange}
              disabled={
                !selectedSessionId ||
                !selectedTermId ||
                !selectedClassId ||
                loadingRuns ||
                matchingRuns.length === 0
              }
              className={styles.select}
            >
              <option value="">
                {!selectedTermId || !selectedClassId
                  ? "Select term & class first"
                  : loadingRuns
                    ? "Loading runs..."
                    : matchingRuns.length === 0
                      ? "No computation runs found"
                      : "Select computation run"}
              </option>
              {matchingRuns.map((run) => (
                <option key={run.id} value={String(run.id)}>
                  Run #{run.id} (v{run.computation_version} • {run.status}
                  {run.is_active ? " • Active" : " • Historical"})
                </option>
              ))}
            </select>
          </div>
        </div>

        {dependentsError && (
          <FormError
            variant="error"
            title="Unable to load terms and classes"
            message={dependentsError}
          />
        )}

        {runsError && (
          <FormError
            variant="error"
            title="Unable to load computation runs"
            message={runsError}
          />
        )}

        {selectedSessionId &&
          selectedTermId &&
          selectedClassId &&
          !loadingRuns &&
          !runsError &&
          matchingRuns.length === 0 && (
            <div className={styles.stateBox}>
              <P14B className={styles.emptyTitle}>
                No computation runs found for{" "}
                {formatClassLabel(selectedClassObj)} in {selectedTermObj?.name}
              </P14B>
              <P12 className={styles.mutedText}>
                Student term result access can only be managed after results have
                been computed for this class and term.
              </P12>
            </div>
          )}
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
          title="Result access update failed"
          message={actionError}
        />
      )}

      {/* Loaded Student Term Results Table */}
      {selectedRunId && (
        <section
          className={styles.card}
          aria-labelledby="block-students-heading"
        >
          <div className={styles.studentsHeader}>
            <div className={styles.headerCopy}>
              <div className={styles.runMetaRow}>
                <H4B id="block-students-heading" className={styles.title}>
                  Students in Run #{selectedRunId}
                </H4B>
                {selectedRunObj && (
                  <RunStatusBadge
                    status={selectedRunObj.status}
                    isActive={selectedRunObj.is_active}
                    compact
                  />
                )}
              </div>
              {!loadingStudents && !studentsError && (
                <P12 className={styles.mutedText}>
                  {counts.total} total • {counts.allowed} publicly accessible •{" "}
                  {counts.blocked} blocked
                </P12>
              )}
            </div>

            <div className={styles.controlsRow}>
              <div className={styles.searchField}>
                <label htmlFor="block-student-search" className={styles.srOnly}>
                  Search students
                </label>
                <input
                  id="block-student-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or reg. number..."
                  className={styles.input}
                />
              </div>

              <div className={styles.filterField}>
                <label htmlFor="block-status-filter" className={styles.srOnly}>
                  Filter by access status
                </label>
                <select
                  id="block-status-filter"
                  value={accessFilter}
                  onChange={(e) => setAccessFilter(e.target.value)}
                  className={styles.select}
                >
                  <option value="all">All students</option>
                  <option value="blocked">Access blocked</option>
                  <option value="allowed">Access available</option>
                </select>
              </div>

              <Button
                type="button"
                variant="secondary"
                disabled={loadingStudents || pendingTermResultId !== null}
                onClick={() => loadRunStudents(selectedRunId)}
                className={styles.inlineBtn}
              >
                Refresh Students
              </Button>
            </div>
          </div>

          {loadingStudents ? (
            <div className={styles.stateBox} aria-busy="true">
              <P14 className={styles.mutedText}>
                Loading student term results for Run #{selectedRunId}...
              </P14>
            </div>
          ) : studentsError ? (
            <FormError
              variant="error"
              title="Unable to load student results"
              message={studentsError}
            />
          ) : studentResults.length === 0 ? (
            <div className={styles.stateBox}>
              <P14 className={styles.mutedText}>
                No student term results are recorded in Run #{selectedRunId}.
              </P14>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className={styles.stateBox}>
              <P14 className={styles.mutedText}>
                No students in this run match the current search or access
                filter.
              </P14>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Reg. Number</th>
                    <th>Student Name</th>
                    <th>Final Average</th>
                    <th>Public Access Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((row) => {
                    const isRowPending = pendingTermResultId === row.id;
                    const studentName = resolveStudentDisplayName(row);
                    const isBlocked = Boolean(row.is_access_blocked);

                    return (
                      <tr key={row.id}>
                        <td className={styles.monoCell}>
                          {row.registration_number || "—"}
                        </td>
                        <td>
                          <P14B className={styles.studentName}>
                            {studentName}
                          </P14B>
                        </td>
                        <td>
                          {row.final_average !== null &&
                          row.final_average !== undefined
                            ? row.final_average
                            : "—"}
                        </td>
                        <td>
                          <span
                            className={`${styles.statusPill} ${
                              isBlocked
                                ? styles.pillBlocked
                                : styles.pillAllowed
                            }`}
                          >
                            <P12B className={styles.pillText}>
                              {isBlocked
                                ? "Public Access Blocked"
                                : "Public Access Available"}
                            </P12B>
                          </span>
                        </td>
                        <td>
                          <Button
                            type="button"
                            variant={isBlocked ? "secondary" : "primary"}
                            disabled={pendingTermResultId !== null}
                            isLoading={isRowPending}
                            loadingText={
                              isBlocked ? "Restoring..." : "Blocking..."
                            }
                            onClick={() =>
                              setConfirmTarget({
                                row,
                                nextBlocked: !isBlocked,
                              })
                            }
                            className={styles.rowBtn}
                          >
                            {isBlocked ? "Restore Access" : "Block Access"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Block / Restore Access Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={
          confirmTarget?.nextBlocked
            ? "Confirm Block Result Access"
            : "Confirm Restore Result Access"
        }
        message={
          confirmTarget?.row
            ? (() => {
                const stName = resolveStudentDisplayName(confirmTarget.row);
                const reg =
                  confirmTarget.row.registration_number || "No Reg. Number";
                const ctx = `${formatClassLabel(selectedClassObj)}, ${selectedTermObj?.name || ""}, ${selectedSessionObj?.name || ""} (Run #${selectedRunId})`;
                if (confirmTarget.nextBlocked) {
                  return `Block public result access for ${stName} (${reg}) in ${ctx}? This blocks public scratch-card result checking and PDF report card download for this student while keeping internal school records intact.`;
                }
                return `Restore public result access for ${stName} (${reg}) in ${ctx}? Public scratch-card checking and PDF download will be permitted if this computation run is published.`;
              })()
            : ""
        }
        confirmLabel={
          confirmTarget?.nextBlocked
            ? "Confirm Block Access"
            : "Confirm Restore Access"
        }
        cancelLabel="Cancel"
        confirmVariant={confirmTarget?.nextBlocked ? "danger" : "primary"}
        isSubmitting={pendingTermResultId !== null}
        loadingText={
          confirmTarget?.nextBlocked ? "Blocking..." : "Restoring..."
        }
        onConfirm={handleConfirmAccessChange}
        onCancel={() => {
          if (pendingTermResultId === null) {
            setConfirmTarget(null);
          }
        }}
      />
    </div>
  );
}

export default ResultAccessBlockingTab;
