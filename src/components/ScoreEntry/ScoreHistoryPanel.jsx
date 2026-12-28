import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ScoreHistoryPanel.module.css";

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

function formatScorePair(ca, exam) {
  if (
    ca === null ||
    ca === undefined ||
    exam === null ||
    exam === undefined
  ) {
    return "None (initial entry)";
  }
  const total = Number(ca) + Number(exam);
  return `CA ${ca} / Exam ${exam} (Total: ${total})`;
}

function formatSourceLabel(source) {
  if (!source) {
    return "API Request";
  }
  return String(source)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function ScoreHistoryPanel({
  scoreId = null,
  studentName = "",
  registrationNumber = "",
  subjectName = "",
  historyData = null,
  isLoading = false,
  errorMessage = "",
  errorStatus = null,
  onRetry,
  showContextHeader = true,
}) {
  const entries = Array.isArray(historyData?.history)
    ? historyData.history
    : [];

  return (
    <div className={styles.panel}>
      {showContextHeader && (studentName || subjectName) && (
        <div className={styles.contextStrip}>
          {studentName && (
            <div className={styles.contextItem}>
              <P12B className={styles.contextLabel}>Student</P12B>
              <P14B className={styles.contextValue}>
                {studentName}
                {registrationNumber ? ` (${registrationNumber})` : ""}
              </P14B>
            </div>
          )}
          {subjectName && (
            <div className={styles.contextItem}>
              <P12B className={styles.contextLabel}>Subject</P12B>
              <P14B className={styles.contextValue}>{subjectName}</P14B>
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <div className={styles.skeletonStack} aria-label="Loading score audit history">
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
        </div>
      ) : errorMessage ? (
        <div className={styles.errorStack}>
          <FormError
            variant="error"
            title={
              errorStatus === 403
                ? "Score history access restricted"
                : errorStatus === 404
                  ? "Score record not found"
                  : "Unable to load score history"
            }
            message={errorMessage}
          />
          {typeof onRetry === "function" &&
            errorStatus !== 403 &&
            errorStatus !== 404 && (
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onRetry}
                  className={styles.retryBtn}
                >
                  Retry
                </Button>
              </div>
            )}
        </div>
      ) : entries.length === 0 ? (
        <div className={styles.emptyBox}>
          <H4B className={styles.emptyTitle}>No Audit History Entries</H4B>
          <P14 className={styles.emptyBody}>
            {scoreId
              ? "No score creation or update audit entries were recorded for this score yet."
              : "Select a saved score record to inspect its audit trail."}
          </P14>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  <P12B className={styles.thLabel}>Action</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Previous Scores</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>New Scores</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Changed By</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Timestamp</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Source</P12B>
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className={styles.row}>
                  <td>
                    <span
                      className={`${styles.actionBadge} ${
                        String(entry.action).toUpperCase() === "CREATE"
                          ? styles.actionCreate
                          : styles.actionUpdate
                      }`}
                    >
                      <P12B className={styles.actionBadgeText}>
                        {entry.action || "UPDATE"}
                      </P12B>
                    </span>
                  </td>
                  <td>
                    <P12 className={styles.scoreTripletOld}>
                      {formatScorePair(
                        entry.old_ca_score,
                        entry.old_exam_score
                      )}
                    </P12>
                  </td>
                  <td>
                    <P12B className={styles.scoreTripletNew}>
                      {formatScorePair(
                        entry.new_ca_score,
                        entry.new_exam_score
                      )}
                    </P12B>
                  </td>
                  <td>
                    <P14B className={styles.actorName}>
                      {entry.changed_by_name || "Authorized Staff"}
                    </P14B>
                  </td>
                  <td>
                    <P12 className={styles.timestamp}>
                      {formatTimestamp(entry.changed_at)}
                    </P12>
                  </td>
                  <td>
                    <span className={styles.sourceBadge}>
                      <P12B className={styles.sourceBadgeText}>
                        {formatSourceLabel(entry.source)}
                      </P12B>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ScoreHistoryPanel;
