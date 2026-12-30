import { useMemo, useState } from "react";
import { isScratchCardCoverageError } from "../../api/resultsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import RunStatusBadge from "./RunStatusBadge";
import styles from "./RunResultsPanel.module.css";

const STUDENTS_PER_PAGE = 15;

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

function formatScoreValue(value) {
  if (value === null || value === undefined) {
    return "—";
  }
  return String(value);
}

function RunResultsPanel({
  run = null,
  results = [],
  schoolName = "",
  sessionLabel = "",
  termLabel = "",
  classLabel = "",
  isLoading = false,
  error = "",
  errorInfo = null,
  onBack,
  onRetry,
}) {
  const [studentQuery, setStudentQuery] = useState("");
  const [expandedStudentId, setExpandedStudentId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredResults = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) {
      return results;
    }
    return results.filter((row) => {
      const name = resolveStudentDisplayName(row).toLowerCase();
      const reg = String(row.registration_number || "").toLowerCase();
      return name.includes(q) || reg.includes(q);
    });
  }, [results, studentQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredResults.length / STUDENTS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const pagedResults = useMemo(() => {
    const start = (safePage - 1) * STUDENTS_PER_PAGE;
    return filteredResults.slice(start, start + STUDENTS_PER_PAGE);
  }, [filteredResults, safePage]);

  const isCoverageBlocked = isScratchCardCoverageError(errorInfo);
  const effectiveErrorMessage = error || errorInfo?.message || "";
  const coverageSummary =
    isCoverageBlocked && errorInfo?.coverage
      ? ` (${errorInfo.coverage.covered_students} of ${errorInfo.coverage.total_students} students covered; ${errorInfo.coverage.missing_students} missing active Scratch Card${errorInfo.coverage.missing_students === 1 ? "" : "s"}).`
      : "";
  const coverageDisplayMessage = isCoverageBlocked
    ? `${effectiveErrorMessage || "Access to these computed results is restricted because Scratch Card coverage is incomplete."}${coverageSummary}`
    : effectiveErrorMessage;

  return (
    <div className={styles.stack}>
      <div className={styles.topBar}>
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          className={styles.backBtn}
        >
          ← Back to Computation Runs
        </Button>

        {onRetry && (
          <Button
            type="button"
            variant="secondary"
            disabled={isLoading}
            onClick={onRetry}
            className={styles.backBtn}
          >
            Refresh Run Details
          </Button>
        )}
      </div>

      {isLoading ? (
        <section className={styles.card} aria-busy="true">
          <P14 className={styles.mutedText}>
            Loading computation run details and computed student results...
          </P14>
        </section>
      ) : !run && effectiveErrorMessage ? (
        <div className={styles.errorStack}>
          <FormError
            variant={isCoverageBlocked ? "warning" : "error"}
            title={
              isCoverageBlocked
                ? "Scratch Card Coverage Required"
                : errorInfo?.status === 403
                  ? "Access Restricted"
                  : "Unable to load computation run"
            }
            message={coverageDisplayMessage}
          />
          {onRetry && (
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={onRetry}
                className={styles.backBtn}
              >
                Retry
              </Button>
            </div>
          )}
        </div>
      ) : !run ? (
        <FormError
          variant="warning"
          title="Computation run unavailable"
          message="No computation run metadata was returned for this selection."
        />
      ) : (
        <>
          {/* Run Metadata Summary */}
          <section className={styles.card} aria-labelledby="run-details-heading">
            <div className={styles.runHeader}>
              <div className={styles.runTitleGroup}>
                <H4B id="run-details-heading" className={styles.title}>
                  Computation Run #{run.id} (Version v{run.computation_version})
                </H4B>
                <P14 className={styles.subtitle}>
                  {schoolName || `School #${run.school_id}`} •{" "}
                  {classLabel || `Class #${run.school_class_id}`} •{" "}
                  {termLabel || `Term #${run.academic_term_id}`} (
                  {sessionLabel || `Session #${run.academic_session_id}`})
                </P14>
              </div>
              <RunStatusBadge
                status={run.status}
                isActive={run.is_active}
                showDescription
              />
            </div>

            <dl className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <dt>
                  <P12B className={styles.metaLabel}>Students Processed</P12B>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>
                    {run.student_count ?? results.length}
                  </P14B>
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt>
                  <P12B className={styles.metaLabel}>Subject Divisor</P12B>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>{run.divisor ?? "—"}</P14B>
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt>
                  <P12B className={styles.metaLabel}>Computed By</P12B>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>
                    {run.computed_by_name || "Unknown Staff"}
                  </P14B>
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt>
                  <P12B className={styles.metaLabel}>Created At</P12B>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>
                    {formatTimestamp(run.created_at)}
                  </P14B>
                </dd>
              </div>
              {run.published_at && (
                <div className={styles.metaItem}>
                  <dt>
                    <P12B className={styles.metaLabel}>Published</P12B>
                  </dt>
                  <dd>
                    <P14B className={styles.metaValue}>
                      {formatTimestamp(run.published_at)}
                      {run.published_by_name ? ` (${run.published_by_name})` : ""}
                    </P14B>
                  </dd>
                </div>
              )}
              {run.unlocked_at && (
                <div className={styles.metaItem}>
                  <dt>
                    <P12B className={styles.metaLabel}>Unlocked</P12B>
                  </dt>
                  <dd>
                    <P14B className={styles.metaValue}>
                      {formatTimestamp(run.unlocked_at)}
                      {run.unlocked_by_name ? ` (${run.unlocked_by_name})` : ""}
                    </P14B>
                  </dd>
                </div>
              )}
              {run.unlock_reason && (
                <div className={styles.metaItemWide}>
                  <dt>
                    <P12B className={styles.metaLabel}>Unlock Reason</P12B>
                  </dt>
                  <dd>
                    <P14 className={styles.metaValue}>{run.unlock_reason}</P14>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Computed Student Results Table or Restricted Notice */}
          {effectiveErrorMessage ? (
            <div className={styles.errorStack}>
              <FormError
                variant={isCoverageBlocked ? "warning" : "error"}
                title={
                  isCoverageBlocked
                    ? "Scratch Card Coverage Required"
                    : errorInfo?.status === 403
                      ? "Access Restricted"
                      : "Unable to load computed student results"
                }
                message={coverageDisplayMessage}
              />
              {onRetry && (
                <div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={onRetry}
                    className={styles.backBtn}
                  >
                    Retry
                  </Button>
                </div>
              )}
            </div>
          ) : (
          <section className={styles.card} aria-labelledby="run-students-heading">
            <div className={styles.studentsHeader}>
              <div>
                <H4B id="run-students-heading" className={styles.title}>
                  Computed Student Results ({filteredResults.length})
                </H4B>
                <P12 className={styles.hint}>
                  Click &ldquo;View Subjects&rdquo; on any row to inspect CA,
                  Exam, Total, Grade, Remark, and missing-score flags. Class
                  position shows &ldquo;—&rdquo; when ranking is unset.
                </P12>
              </div>

              <div className={styles.searchBox}>
                <label htmlFor="run-students-search" className={styles.srOnly}>
                  Search students in run
                </label>
                <input
                  id="run-students-search"
                  type="search"
                  value={studentQuery}
                  onChange={(e) => {
                    setStudentQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search by student name or reg. no..."
                  className={styles.searchInput}
                />
              </div>
            </div>

            {results.length === 0 ? (
              <P14 className={styles.mutedText}>
                No student term results were recorded in this computation run.
              </P14>
            ) : filteredResults.length === 0 ? (
              <P14 className={styles.mutedText}>
                No students in this run match &ldquo;{studentQuery.trim()}&rdquo;.
              </P14>
            ) : (
              <>
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Reg. Number</th>
                        <th>Student Name</th>
                        <th>Subjects</th>
                        <th>Total Score</th>
                        <th>Final Average</th>
                        <th>Position</th>
                        <th>Public Access</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedResults.map((row) => {
                        const isExpanded = expandedStudentId === row.id;
                        const subjectList = Array.isArray(row.subjects)
                          ? row.subjects
                          : [];

                        return (
                          <tr key={row.id}>
                            <td className={styles.monoCell}>
                              {row.registration_number || "—"}
                            </td>
                            <td className={styles.nameCell}>
                              <P14B className={styles.studentName}>
                                {resolveStudentDisplayName(row)}
                              </P14B>
                            </td>
                            <td>{row.subjects_offered ?? subjectList.length}</td>
                            <td>{formatScoreValue(row.total_score)}</td>
                            <td>{formatScoreValue(row.final_average)}</td>
                            <td>
                              {row.position !== null && row.position !== undefined
                                ? `${row.position} / ${row.total_students ?? "—"}`
                                : "—"}
                            </td>
                            <td>
                              <span
                                className={`${styles.accessPill} ${
                                  row.is_access_blocked
                                    ? styles.accessBlocked
                                    : styles.accessAllowed
                                }`}
                              >
                                <P12B className={styles.accessPillText}>
                                  {row.is_access_blocked ? "Blocked" : "Allowed"}
                                </P12B>
                              </span>
                            </td>
                            <td>
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={() =>
                                  setExpandedStudentId(isExpanded ? null : row.id)
                                }
                                className={styles.rowActionBtn}
                              >
                                {isExpanded ? "Hide Subjects" : "View Subjects"}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {expandedStudentId !== null && (
                  (() => {
                    const selectedRow = filteredResults.find(
                      (r) => r.id === expandedStudentId
                    );
                    if (!selectedRow) {
                      return null;
                    }
                    const subjects = Array.isArray(selectedRow.subjects)
                      ? selectedRow.subjects
                      : [];
                    return (
                      <div
                        className={styles.subjectDrawer}
                        aria-label="Selected student subject breakdown"
                      >
                        <div className={styles.drawerHeader}>
                          <div>
                            <P14B className={styles.drawerTitle}>
                              Subject Breakdown —{" "}
                              {resolveStudentDisplayName(selectedRow)} (
                              {selectedRow.registration_number || "No Reg. No."})
                            </P14B>
                            <P12 className={styles.hint}>
                              Total: {formatScoreValue(selectedRow.total_score)} •
                              Average:{" "}
                              {formatScoreValue(selectedRow.final_average)} •
                              Subjects Offered:{" "}
                              {selectedRow.subjects_offered ?? subjects.length}
                            </P12>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setExpandedStudentId(null)}
                            className={styles.rowActionBtn}
                          >
                            Close Breakdown
                          </Button>
                        </div>

                        {subjects.length === 0 ? (
                          <P14 className={styles.mutedText}>
                            No subject results recorded for this student in this
                            run.
                          </P14>
                        ) : (
                          <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                              <thead>
                                <tr>
                                  <th>Subject</th>
                                  <th>Code</th>
                                  <th>CA</th>
                                  <th>Exam</th>
                                  <th>Total</th>
                                  <th>Grade</th>
                                  <th>Remark</th>
                                  <th>Class Avg / High / Low</th>
                                </tr>
                              </thead>
                              <tbody>
                                {subjects.map((subj) => (
                                  <tr key={subj.id}>
                                    <td className={styles.nameCell}>
                                      {subj.subject_name ||
                                        `Subject #${subj.subject_id}`}
                                      {subj.is_score_missing && (
                                        <span className={styles.missingBadge}>
                                          Missing Score
                                        </span>
                                      )}
                                    </td>
                                    <td>{subj.subject_code || "—"}</td>
                                    <td>
                                      {formatScoreValue(subj.ca_score)}
                                      {subj.ca_weight !== undefined &&
                                      subj.ca_weight !== null
                                        ? ` / ${subj.ca_weight}`
                                        : ""}
                                    </td>
                                    <td>
                                      {formatScoreValue(subj.exam_score)}
                                      {subj.exam_weight !== undefined &&
                                      subj.exam_weight !== null
                                        ? ` / ${subj.exam_weight}`
                                        : ""}
                                    </td>
                                    <td>
                                      <strong>
                                        {formatScoreValue(subj.total_score)}
                                      </strong>
                                    </td>
                                    <td>{subj.grade ?? "—"}</td>
                                    <td>{subj.remark ?? "—"}</td>
                                    <td>
                                      {formatScoreValue(subj.class_average)} /{" "}
                                      {formatScoreValue(subj.class_highest)} /{" "}
                                      {formatScoreValue(subj.class_lowest)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}

                {totalPages > 1 && (
                  <div className={styles.paginationRow}>
                    <P12 className={styles.hint}>
                      Page {safePage} of {totalPages} (Showing{" "}
                      {(safePage - 1) * STUDENTS_PER_PAGE + 1}–
                      {Math.min(
                        safePage * STUDENTS_PER_PAGE,
                        filteredResults.length
                      )}{" "}
                      of {filteredResults.length} students)
                    </P12>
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
                  </div>
                )}
              </>
            )}
          </section>
          )}
        </>
      )}
    </div>
  );
}

export default RunResultsPanel;
