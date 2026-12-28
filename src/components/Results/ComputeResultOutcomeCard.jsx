import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./ComputeResultOutcomeCard.module.css";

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

function ComputeResultOutcomeCard({
  run,
  schoolName,
  sessionName,
  termName,
  classNameLabel,
  canViewRuns = false,
  onOpenRun,
  onResetOutcome,
}) {
  if (!run) {
    return null;
  }

  return (
    <section
      className={styles.card}
      role="status"
      aria-live="polite"
      aria-labelledby="compute-outcome-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.headerCopy}>
          <div className={styles.badgeRow}>
            <span className={styles.successBadge}>
              <P12B className={styles.badgeText}>New Computation Run Created</P12B>
            </span>
            {run.status && (
              <span className={styles.statusBadge}>
                <P12B className={styles.badgeText}>{run.status}</P12B>
              </span>
            )}
          </div>
          <H4B id="compute-outcome-heading" className={styles.title}>
            Results Computed Successfully (Run #{run.id})
          </H4B>
          <P14 className={styles.subtitle}>
            Version {run.computation_version ?? "—"} is now active for{" "}
            {classNameLabel || `Class #${run.school_class_id}`} in{" "}
            {termName || `Term #${run.academic_term_id}`} (
            {sessionName || `Session #${run.academic_session_id}`}). Raw score
            entry is locked while this run remains {run.status || "COMPUTED"}.
          </P14>
        </div>
      </div>

      <dl className={styles.metaGrid}>
        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Run ID</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>#{run.id}</P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Version</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              v{run.computation_version ?? "—"}
            </P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Status</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>{run.status || "—"}</P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>School</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              {schoolName || `School #${run.school_id}`}
            </P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Academic Session</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              {sessionName || `Session #${run.academic_session_id}`}
            </P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Academic Term</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              {termName || `Term #${run.academic_term_id}`}
            </P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>School Class</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              {classNameLabel || `Class #${run.school_class_id}`}
            </P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Active Offerings (Divisor)</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              {run.divisor ?? "—"}
            </P14B>
          </dd>
        </div>

        <div className={styles.metaItem}>
          <dt>
            <P12B className={styles.metaLabel}>Students Processed</P12B>
          </dt>
          <dd>
            <P14B className={styles.metaValue}>
              {run.student_count ?? "—"}
            </P14B>
          </dd>
        </div>

        {run.computed_by_name && (
          <div className={styles.metaItem}>
            <dt>
              <P12B className={styles.metaLabel}>Computed By</P12B>
            </dt>
            <dd>
              <P14B className={styles.metaValue}>{run.computed_by_name}</P14B>
            </dd>
          </div>
        )}

        {run.created_at && (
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
        )}
      </dl>

      <div className={styles.noteBox}>
        <P12 className={styles.noteText}>
          This run snapshotted the school&apos;s current CA/Exam weights and
          grading bands. Missing subject scores are recorded as missing with
          zero totals, and class positions remain unset until ranking is
          finalized.
        </P12>
      </div>

      <div className={styles.actions}>
        {canViewRuns ? (
          <Button
            type="button"
            variant="primary"
            onClick={() => onOpenRun?.(run.id)}
            className={styles.actionBtn}
          >
            Inspect Run #{run.id} in Computation Runs
          </Button>
        ) : (
          <P12 className={styles.permissionNote}>
            Run #{run.id} was created. The <code>view_results</code> permission
            is required to inspect student results.
          </P12>
        )}

        <Button
          type="button"
          variant="secondary"
          onClick={onResetOutcome}
          className={styles.actionBtn}
        >
          Dismiss Outcome Summary
        </Button>
      </div>
    </section>
  );
}

export default ComputeResultOutcomeCard;
