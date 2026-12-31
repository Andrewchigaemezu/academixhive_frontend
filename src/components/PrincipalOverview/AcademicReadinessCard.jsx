import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import RunStatusBadge from "../Results/RunStatusBadge";
import styles from "./AcademicReadinessCard.module.css";

function formatIsoDate(value, fallback = "—") {
  if (!value) {
    return fallback;
  }
  return String(value).slice(0, 10);
}

function AcademicReadinessCard({
  activeSession = null,
  activeTerm = null,
  resultConfig = null,
  resultConfigAvailable = false,
  activeSuspensions = null,
  suspensionsAvailable = false,
  runsSummary = null,
  runsAvailable = false,
  permissions = [],
  isLoading = false,
}) {
  const permSet = new Set(permissions);
  const canAcademic = permSet.has("manage_academic_sessions");
  const canResultConfig = permSet.has("manage_result_settings");
  const canSuspensions = permSet.has("manage_score_entry_suspension");
  const canResults = permSet.has("view_results");

  const safeSuspensions = Array.isArray(activeSuspensions)
    ? activeSuspensions
    : [];
  const recentRuns = Array.isArray(runsSummary?.recentRuns)
    ? runsSummary.recentRuns
    : [];

  return (
    <section
      className={styles.card}
      aria-labelledby="principal-readiness-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="principal-readiness-heading" className={styles.title}>
            Academic Readiness &amp; Result Pipeline
          </H4B>
          <P12 className={styles.subtitle}>
            Active academic period, grading weights, score-entry locks, and
            latest class result computation runs.
          </P12>
        </div>
        {canAcademic && (
          <Link to="/dashboard/academic" className={styles.headerLink}>
            <P12B className={styles.headerLinkText}>Academic Setup →</P12B>
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className={styles.skeletonGroup} aria-label="Loading academic readiness">
          <div className={styles.skeletonBox} />
          <div className={styles.skeletonBox} />
        </div>
      ) : (
        <div className={styles.rowsStack}>
          <div className={styles.infoPanel}>
            <div className={styles.infoItem}>
              <P12 className={styles.infoLabel}>Active Session &amp; Dates</P12>
              <P14B className={styles.infoValue}>
                {activeSession ? activeSession.name : "No academic session"}
              </P14B>
              <P12 className={styles.infoSubtext}>
                {activeSession
                  ? `${formatIsoDate(activeSession.start_date)} to ${formatIsoDate(activeSession.end_date)}`
                  : "Create and activate a session"}
              </P12>
            </div>

            <div className={styles.infoItem}>
              <P12 className={styles.infoLabel}>Active Term &amp; Dates</P12>
              <P14B className={styles.infoValue}>
                {activeTerm ? activeTerm.name : "No active term"}
              </P14B>
              <P12 className={styles.infoSubtext}>
                {activeTerm
                  ? `${formatIsoDate(activeTerm.start_date)} to ${formatIsoDate(activeTerm.end_date)}`
                  : "Activate a term under the active session"}
              </P12>
            </div>

            <div className={styles.infoItem}>
              <P12 className={styles.infoLabel}>Assessment Weights</P12>
              <P14B className={styles.infoValue}>
                {resultConfigAvailable && resultConfig
                  ? `CA ${resultConfig.ca_weight}% / Exam ${resultConfig.exam_weight}%`
                  : "Unavailable"}
              </P14B>
              <P12 className={styles.infoSubtext}>
                {resultConfigAvailable && resultConfig
                  ? resultConfig.is_configured
                    ? "Grading scale configured"
                    : "System default weights (grading bands pending)"
                  : canResultConfig
                    ? "Could not load configuration"
                    : "Requires manage_result_settings"}
              </P12>
            </div>

            <div className={styles.infoItem}>
              <P12 className={styles.infoLabel}>Score Entry Control</P12>
              <P14B className={styles.infoValue}>
                {!suspensionsAvailable
                  ? "Unavailable"
                  : safeSuspensions.length === 0
                    ? "Open (No Suspensions)"
                    : `${safeSuspensions.length} Active Suspension${
                        safeSuspensions.length === 1 ? "" : "s"
                      }`}
              </P14B>
              {canSuspensions && (
                <Link to="/dashboard/scores/control" className={styles.inlineLink}>
                  <P12B className={styles.inlineLinkText}>
                    Manage Suspensions
                  </P12B>
                </Link>
              )}
            </div>
          </div>

          <div className={styles.runsSection}>
            <div className={styles.runsHeader}>
              <P12B className={styles.runsHeading}>
                Recent Computation Runs
              </P12B>
              {canResults && (
                <Link to="/dashboard/results" className={styles.inlineLink}>
                  <P12B className={styles.inlineLinkText}>
                    Open Results Workspace →
                  </P12B>
                </Link>
              )}
            </div>

            {!runsAvailable ? (
              <P12 className={styles.mutedText}>
                Computation runs summary is unavailable for your account.
              </P12>
            ) : recentRuns.length === 0 ? (
              <P14 className={styles.mutedText}>
                No result computation runs have been executed for this school yet.
              </P14>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Run</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Class / Term</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Students</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Status</P12B>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentRuns.map((run) => (
                      <tr key={run.id} className={styles.row}>
                        <td>
                          <P12B className={styles.runIdText}>
                            Run #{run.id}
                            {run.computation_version
                              ? ` (v${run.computation_version})`
                              : ""}
                          </P12B>
                        </td>
                        <td>
                          <P12 className={styles.cellText}>
                            {run.class_name || `Class #${run.school_class_id}`}{" "}
                            •{" "}
                            {run.term_name || `Term #${run.academic_term_id}`}
                          </P12>
                        </td>
                        <td>
                          <P12 className={styles.cellText}>
                            {run.student_count}
                          </P12>
                        </td>
                        <td>
                          <RunStatusBadge status={run.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default AcademicReadinessCard;
