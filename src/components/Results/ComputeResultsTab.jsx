import { useCallback, useEffect, useRef, useState } from "react";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../../api/academicSetupApi";
import { normalizeApiError } from "../../api/apiClient";
import { computeResults } from "../../api/resultsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import ComputeResultOutcomeCard from "./ComputeResultOutcomeCard";
import styles from "./ComputeResultsTab.module.css";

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
  return `${schoolClass.level || ""} ${schoolClass.arm || ""}`.trim() || `Class #${schoolClass.id}`;
}

function ComputeResultsTab({
  authContext,
  onOpenRun,
  onNavigateToRuns,
}) {
  const {
    isSuperAdmin,
    canComputeResults,
    canViewRuns,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const schoolId = parsePosInt(targetSchoolId);
  const schoolQueryParam = isSuperAdmin ? schoolId : undefined;

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(
    Boolean(canComputeResults && schoolId)
  );
  const [sessionsError, setSessionsError] = useState("");

  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loadingDependents, setLoadingDependents] = useState(false);
  const [dependentsError, setDependentsError] = useState("");

  const [selectedTermId, setSelectedTermId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [createdRun, setCreatedRun] = useState(null);

  const isSubmittingRef = useRef(false);
  const sessionsReqSeqRef = useRef(0);
  const dependentsReqSeqRef = useRef(0);
  const sessionsAbortRef = useRef(null);
  const dependentsAbortRef = useRef(null);

  const loadSessions = useCallback(
    async () => {
      if (!canComputeResults || !schoolId) {
        return;
      }

      sessionsAbortRef.current?.abort();
      const controller = new AbortController();
      sessionsAbortRef.current = controller;

      const seq = ++sessionsReqSeqRef.current;
      setLoadingSessions(true);
      setSessionsError("");

      try {
        const list = await getAcademicSessions({
          schoolId: schoolQueryParam,
          signal: controller.signal,
        });
        if (seq !== sessionsReqSeqRef.current || controller.signal.aborted) {
          return;
        }
        setSessions(Array.isArray(list) ? list : []);
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== sessionsReqSeqRef.current) {
          return;
        }
        setSessions([]);
        setSessionsError(
          norm.message || "Unable to load academic sessions for this school."
        );
      } finally {
        if (seq === sessionsReqSeqRef.current && !controller.signal.aborted) {
          setLoadingSessions(false);
        }
      }
    },
    [canComputeResults, schoolId, schoolQueryParam]
  );

  // Initial load on mount / school workspace remount (via component key)
  useEffect(() => {
    if (!canComputeResults || !schoolId) {
      return undefined;
    }

    const controller = new AbortController();
    sessionsAbortRef.current = controller;
    const seq = ++sessionsReqSeqRef.current;

    getAcademicSessions({
      schoolId: schoolQueryParam,
      signal: controller.signal,
    })
      .then((list) => {
        if (seq !== sessionsReqSeqRef.current || controller.signal.aborted) {
          return;
        }
        setSessions(Array.isArray(list) ? list : []);
        setSessionsError("");
      })
      .catch((error) => {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== sessionsReqSeqRef.current) {
          return;
        }
        setSessions([]);
        setSessionsError(
          norm.message || "Unable to load academic sessions for this school."
        );
      })
      .finally(() => {
        if (seq === sessionsReqSeqRef.current && !controller.signal.aborted) {
          setLoadingSessions(false);
        }
      });

    return () => {
      controller.abort();
      dependentsAbortRef.current?.abort();
    };
  }, [canComputeResults, schoolId, schoolQueryParam]);

  const loadDependents = useCallback(
    async (sessionIdValue) => {
      dependentsAbortRef.current?.abort();
      const validSessionId = parsePosInt(sessionIdValue);
      if (!canComputeResults || !schoolId || !validSessionId) {
        setLoadingDependents(false);
        return;
      }

      const controller = new AbortController();
      dependentsAbortRef.current = controller;

      const seq = ++dependentsReqSeqRef.current;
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

        if (seq !== dependentsReqSeqRef.current || controller.signal.aborted) {
          return;
        }

        setTerms(Array.isArray(termsList) ? termsList : []);
        setClasses(Array.isArray(classesList) ? classesList : []);
      } catch (error) {
        const norm = normalizeApiError(error);
        if (norm.isCanceled || seq !== dependentsReqSeqRef.current) {
          return;
        }
        setTerms([]);
        setClasses([]);
        setDependentsError(
          norm.message ||
            "Unable to load terms and classes for the selected academic session."
        );
      } finally {
        if (seq === dependentsReqSeqRef.current && !controller.signal.aborted) {
          setLoadingDependents(false);
        }
      }
    },
    [canComputeResults, schoolId, schoolQueryParam]
  );

  if (!canComputeResults) {
    return (
      <FormError
        variant="error"
        title="Permission required"
        message="You do not hold manage_result_computation permission to compute results."
      />
    );
  }

  if (!schoolId) {
    return (
      <FormError
        variant="error"
        title="School context required"
        message="Select an active school before configuring or running result computation."
      />
    );
  }

  const selectedSession =
    sessions.find((s) => String(s.id) === String(selectedSessionId)) || null;
  const selectedTerm =
    terms.find((t) => String(t.id) === String(selectedTermId)) || null;
  const selectedClass =
    classes.find((c) => String(c.id) === String(selectedClassId)) || null;

  const validSessionId = selectedSession ? parsePosInt(selectedSession.id) : null;
  const validTermId = selectedTerm ? parsePosInt(selectedTerm.id) : null;
  const validClassId = selectedClass ? parsePosInt(selectedClass.id) : null;

  const isScopeComplete = Boolean(
    schoolId && validSessionId && validTermId && validClassId
  );

  const isSelectionDisabled =
    isSubmitting || loadingSessions || Boolean(sessionsError);
  const canSelectTerm =
    Boolean(selectedSession) &&
    !loadingDependents &&
    !dependentsError &&
    terms.length > 0 &&
    !isSubmitting;
  const canSelectClass =
    Boolean(selectedSession) &&
    !loadingDependents &&
    !dependentsError &&
    classes.length > 0 &&
    !isSubmitting;

  function handleSessionChange(event) {
    if (isSubmitting) {
      return;
    }
    const nextSessionId = event.target.value;
    setSelectedSessionId(nextSessionId);
    setSelectedTermId("");
    setSelectedClassId("");
    setTerms([]);
    setClasses([]);
    setDependentsError("");
    setSubmitError(null);
    setCreatedRun(null);
    loadDependents(nextSessionId);
  }

  function handleTermChange(event) {
    if (isSubmitting) {
      return;
    }
    setSelectedTermId(event.target.value);
    setSubmitError(null);
    setCreatedRun(null);
  }

  function handleClassChange(event) {
    if (isSubmitting) {
      return;
    }
    setSelectedClassId(event.target.value);
    setSubmitError(null);
    setCreatedRun(null);
  }

  function handleOpenConfirm() {
    if (!isScopeComplete || isSubmitting) {
      return;
    }
    setSubmitError(null);
    setConfirmOpen(true);
  }

  async function handleConfirmCompute() {
    if (!isScopeComplete || isSubmittingRef.current) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const run = await computeResults({
        school_id: schoolId,
        academic_session_id: validSessionId,
        academic_term_id: validTermId,
        school_class_id: validClassId,
      });

      setCreatedRun(run);
      setConfirmOpen(false);
    } catch (error) {
      const norm = normalizeApiError(error);
      const isAmbiguous =
        norm.code === "NETWORK_ERROR" ||
        (typeof norm.status === "number" && norm.status >= 500);
      const isConflictError =
        norm.status === 400 &&
        /already been computed|already been published/i.test(norm.message || "");

      setConfirmOpen(false);
      setSubmitError({
        message:
          norm.message || "Unable to complete result computation.",
        isAmbiguous,
        isConflictError,
        status: norm.status,
      });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const outcomeSessionName =
    createdRun &&
    (sessions.find((s) => Number(s.id) === Number(createdRun.academic_session_id))
      ?.name ||
      selectedSession?.name ||
      "");
  const outcomeTermName =
    createdRun &&
    (terms.find((t) => Number(t.id) === Number(createdRun.academic_term_id))
      ?.name ||
      selectedTerm?.name ||
      "");
  const outcomeClassObj =
    createdRun &&
    (classes.find((c) => Number(c.id) === Number(createdRun.school_class_id)) ||
      selectedClass);
  const outcomeClassName = outcomeClassObj
    ? formatClassLabel(outcomeClassObj)
    : "";

  return (
    <div
      role="tabpanel"
      id="results-panel-compute"
      aria-labelledby="results-tab-compute"
      className={styles.stack}
    >
      {/* Introduction Card */}
      <section className={styles.introCard}>
        <div className={styles.introHeader}>
          <div className={styles.introCopy}>
            <H4B className={styles.sectionTitle}>Compute Term Results</H4B>
            <P14 className={styles.sectionSubtitle}>
              Select an academic session, academic term, and school class to
              compute term totals, subject averages, and grade snapshots for
              currently placed students. Computation runs atomically and locks
              raw score entry until unlocked.
            </P14>
          </div>
          <span className={styles.scopePill}>
            <P12B className={styles.scopePillText}>Single Class &amp; Term</P12B>
          </span>
        </div>
      </section>

      {/* Main Selection + Summary Layout */}
      <div className={styles.workspaceGrid}>
        {/* Left: Academic Scope Selectors */}
        <section
          className={styles.card}
          aria-labelledby="compute-scope-selectors-heading"
        >
          <div className={styles.cardHeader}>
            <div>
              <H4B id="compute-scope-selectors-heading" className={styles.cardTitle}>
                1. Select Computation Scope
              </H4B>
              <P12 className={styles.cardHint}>
                All four dimensions (School, Session, Term, Class) are verified
                before computing.
              </P12>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting || loadingSessions || loadingDependents}
              onClick={() => {
                setSubmitError(null);
                if (selectedSessionId) {
                  loadDependents(selectedSessionId);
                } else {
                  loadSessions();
                }
              }}
              className={styles.refreshBtn}
            >
              Refresh Setup
            </Button>
          </div>

          {sessionsError && (
            <div className={styles.errorWithAction}>
              <FormError
                variant="error"
                title="Unable to load academic sessions"
                message={sessionsError}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => loadSessions()}
                className={styles.inlineBtn}
              >
                Retry Loading Sessions
              </Button>
            </div>
          )}

          {!loadingSessions && !sessionsError && sessions.length === 0 && (
            <FormError
              variant="warning"
              title="No academic sessions found"
              message="Create at least one academic session under Academic Setup before computing results."
            />
          )}

          <div className={styles.formGrid}>
            {/* Academic Session */}
            <div className={styles.field}>
              <label htmlFor="compute-session-select">
                <P12B className={styles.labelText}>Academic Session</P12B>
              </label>
              <select
                id="compute-session-select"
                value={selectedSessionId}
                onChange={handleSessionChange}
                disabled={isSelectionDisabled || sessions.length === 0}
                className={styles.select}
              >
                <option value="">
                  {loadingSessions
                    ? "Loading academic sessions..."
                    : sessions.length === 0
                      ? "No academic sessions available"
                      : "Select academic session"}
                </option>
                {sessions.map((session) => (
                  <option key={session.id} value={String(session.id)}>
                    {session.name}
                    {session.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
              {selectedSession && (
                <P12 className={styles.helperText}>
                  {selectedSession.start_date && selectedSession.end_date
                    ? `${selectedSession.start_date} to ${selectedSession.end_date}`
                    : selectedSession.is_active
                      ? "Active session"
                      : "Historical session"}
                </P12>
              )}
            </div>

            {/* Academic Term */}
            <div className={styles.field}>
              <label htmlFor="compute-term-select">
                <P12B className={styles.labelText}>Academic Term</P12B>
              </label>
              <select
                id="compute-term-select"
                value={selectedTermId}
                onChange={handleTermChange}
                disabled={!canSelectTerm}
                className={styles.select}
              >
                <option value="">
                  {!selectedSession
                    ? "Select a session first"
                    : loadingDependents
                      ? "Loading terms..."
                      : dependentsError
                        ? "Failed to load terms"
                        : terms.length === 0
                          ? "No terms configured for this session"
                          : "Select academic term"}
                </option>
                {terms.map((term) => (
                  <option key={term.id} value={String(term.id)}>
                    {term.name}
                    {term.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
              {selectedSession && !loadingDependents && !dependentsError && terms.length === 0 && (
                <P12 className={styles.warningText}>
                  No academic terms belong to {selectedSession.name}.
                </P12>
              )}
            </div>

            {/* School Class */}
            <div className={styles.field}>
              <label htmlFor="compute-class-select">
                <P12B className={styles.labelText}>School Class</P12B>
              </label>
              <select
                id="compute-class-select"
                value={selectedClassId}
                onChange={handleClassChange}
                disabled={!canSelectClass}
                className={styles.select}
              >
                <option value="">
                  {!selectedSession
                    ? "Select a session first"
                    : loadingDependents
                      ? "Loading classes..."
                      : dependentsError
                        ? "Failed to load classes"
                        : classes.length === 0
                          ? "No classes configured for this session"
                          : "Select school class"}
                </option>
                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={String(schoolClass.id)}>
                    {formatClassLabel(schoolClass)}
                  </option>
                ))}
              </select>
              {selectedSession && !loadingDependents && !dependentsError && classes.length === 0 && (
                <P12 className={styles.warningText}>
                  No school classes belong to {selectedSession.name}.
                </P12>
              )}
            </div>
          </div>

          {dependentsError && (
            <div className={styles.errorWithAction}>
              <FormError
                variant="error"
                title="Unable to load terms and classes"
                message={dependentsError}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => loadDependents(selectedSessionId)}
                className={styles.inlineBtn}
              >
                Retry Loading Terms &amp; Classes
              </Button>
            </div>
          )}
        </section>

        {/* Right: Computation Scope Summary & Trigger */}
        <section
          className={styles.card}
          aria-labelledby="compute-summary-heading"
        >
          <div className={styles.cardHeader}>
            <div>
              <H4B id="compute-summary-heading" className={styles.cardTitle}>
                2. Computation Scope Summary
              </H4B>
              <P12 className={styles.cardHint}>
                Verify the exact target scope before launching computation.
              </P12>
            </div>
          </div>

          <dl className={styles.summaryList}>
            <div className={styles.summaryRow}>
              <dt>
                <P12B className={styles.summaryLabel}>School</P12B>
              </dt>
              <dd>
                <P14B className={styles.summaryValue}>
                  {targetSchool?.name || `School #${schoolId}`}
                </P14B>
              </dd>
            </div>

            <div className={styles.summaryRow}>
              <dt>
                <P12B className={styles.summaryLabel}>Academic Session</P12B>
              </dt>
              <dd>
                <P14B
                  className={
                    selectedSession ? styles.summaryValue : styles.summaryPending
                  }
                >
                  {selectedSession ? selectedSession.name : "Not selected"}
                </P14B>
              </dd>
            </div>

            <div className={styles.summaryRow}>
              <dt>
                <P12B className={styles.summaryLabel}>Academic Term</P12B>
              </dt>
              <dd>
                <P14B
                  className={
                    selectedTerm ? styles.summaryValue : styles.summaryPending
                  }
                >
                  {selectedTerm ? selectedTerm.name : "Not selected"}
                </P14B>
              </dd>
            </div>

            <div className={styles.summaryRow}>
              <dt>
                <P12B className={styles.summaryLabel}>School Class</P12B>
              </dt>
              <dd>
                <P14B
                  className={
                    selectedClass ? styles.summaryValue : styles.summaryPending
                  }
                >
                  {selectedClass ? formatClassLabel(selectedClass) : "Not selected"}
                </P14B>
              </dd>
            </div>
          </dl>

          <div className={styles.rulesNote}>
            <P12 className={styles.rulesText}>
              Backend prerequisites checked on submission: active subject
              offerings, currently placed students, valid grading bands, and
              raw CA/Exam score limits. Missing subject scores default to 0
              with missing indicators.
            </P12>
          </div>

          <div className={styles.submitRow}>
            <Button
              type="button"
              variant="primary"
              disabled={!isScopeComplete || loadingDependents}
              isLoading={isSubmitting}
              loadingText="Computing results..."
              onClick={handleOpenConfirm}
              className={styles.computeBtn}
            >
              Compute Results
            </Button>
          </div>
        </section>
      </div>

      {/* Submission Error State */}
      {submitError && (
        <section className={styles.errorContainer} aria-live="assertive">
          <FormError
            variant="error"
            title={
              submitError.isAmbiguous
                ? "Computation status unconfirmed"
                : submitError.isConflictError
                  ? "Existing active computation run prevents recomputation"
                  : "Result computation could not be completed"
            }
            message={
              submitError.isAmbiguous
                ? `${submitError.message} Because the connection or server response was interrupted, verify whether a new run was recorded under Computation Runs before retrying.`
                : submitError.message
            }
          />
          {(submitError.isAmbiguous || submitError.isConflictError) &&
            canViewRuns && (
              <div className={styles.errorActionRow}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onNavigateToRuns?.()}
                  className={styles.inlineBtn}
                >
                  Check Computation Runs
                </Button>
              </div>
            )}
        </section>
      )}

      {/* Successful Computation Run Outcome */}
      {createdRun && (
        <ComputeResultOutcomeCard
          run={createdRun}
          schoolName={targetSchool?.name}
          sessionName={outcomeSessionName}
          termName={outcomeTermName}
          classNameLabel={outcomeClassName}
          canViewRuns={canViewRuns}
          onOpenRun={onOpenRun}
          onResetOutcome={() => setCreatedRun(null)}
        />
      )}

      {/* Pre-Submission Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirm Result Computation"
        message={
          isScopeComplete
            ? `Compute term results for ${targetSchool?.name || `School #${schoolId}`} — ${formatClassLabel(selectedClass)}, ${selectedTerm?.name}, ${selectedSession?.name}? This creates a new COMPUTED run, snapshots assessment weights and grading bands, locks raw score entry, and supersedes any active UNLOCKED run for this class and term.`
            : ""
        }
        confirmLabel="Confirm & Compute"
        cancelLabel="Cancel"
        confirmVariant="primary"
        isSubmitting={isSubmitting}
        loadingText="Computing results..."
        onConfirm={handleConfirmCompute}
        onCancel={() => {
          if (!isSubmitting) {
            setConfirmOpen(false);
          }
        }}
      />
    </div>
  );
}

export default ComputeResultsTab;
