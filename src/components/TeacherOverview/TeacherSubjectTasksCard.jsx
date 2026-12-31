import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./TeacherSubjectTasksCard.module.css";

function buildScoreSheetUrl(item) {
  const params = new URLSearchParams();
  if (item?.academic_session_id) {
    params.set("sessionId", String(item.academic_session_id));
  }
  if (item?.academic_term_id) {
    params.set("termId", String(item.academic_term_id));
  }
  if (item?.school_class_id) {
    params.set("classId", String(item.school_class_id));
  }
  if (item?.class_subject_offering_id) {
    params.set("offeringId", String(item.class_subject_offering_id));
  }
  const query = params.toString();
  return query ? `/dashboard/scores?${query}` : "/dashboard/scores";
}

function TeacherSubjectTasksCard({
  subjectAssignments = [],
  progressByOffering = {},
  suspensionByClassTerm = {},
  truncatedOfferings = false,
  permissions = [],
  isLoading = false,
  isActivityLoading = false,
  onRefresh = null,
  isRefreshing = false,
}) {
  const safeSubjects = Array.isArray(subjectAssignments)
    ? subjectAssignments
    : [];
  const permSet = new Set(permissions);
  const canOpenScores =
    permSet.has("enter_scores") || permSet.has("view_score_sheets");

  return (
    <section
      className={styles.card}
      aria-labelledby="teacher-subject-tasks-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="teacher-subject-tasks-heading" className={styles.title}>
            Assigned Subjects &amp; Score Entry Tasks
          </H4B>
          <P12 className={styles.subtitle}>
            Subject score-sheet completion and live entry window status for your
            assigned classes.
          </P12>
        </div>

        <div className={styles.headerActions}>
          <Link to="/dashboard/my-assignments" className={styles.headerLink}>
            <P12B className={styles.headerLinkText}>All Assignments →</P12B>
          </Link>
          {typeof onRefresh === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRefresh}
              isLoading={isRefreshing}
              loadingText="Refreshing..."
            >
              Refresh
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div
          className={styles.skeletonList}
          aria-label="Loading assigned subjects"
        >
          <div className={styles.skeletonItem} />
          <div className={styles.skeletonItem} />
          <div className={styles.skeletonItem} />
        </div>
      ) : safeSubjects.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>
            No active subject assignments yet
          </P14B>
          <P14 className={styles.emptyBody}>
            Once your Principal or ICT Admin assigns you to class subjects,
            your score-sheet entry tasks will appear here.
          </P14>
        </div>
      ) : (
        <div className={styles.list}>
          {safeSubjects.map((item) => {
            const offeringId = item.class_subject_offering_id;
            const prog = progressByOffering[offeringId] || null;
            const pairKey = `${item.school_class_id}:${item.academic_term_id}`;
            const suspension = suspensionByClassTerm[pairKey] || null;

            const hasProgress =
              prog && prog.total !== null && prog.total !== undefined;
            const percent =
              hasProgress && prog.total > 0
                ? Math.min(100, Math.round((prog.entered / prog.total) * 100))
                : 0;

            return (
              <article
                key={item.assignment_id || offeringId}
                className={styles.itemCard}
              >
                <div className={styles.itemTop}>
                  <div className={styles.subjectBlock}>
                    <div className={styles.subjectTitleRow}>
                      <P14B className={styles.subjectName}>
                        {item.subject_name}
                      </P14B>
                      {item.subject_code && (
                        <span className={styles.codePill}>
                          <P12 className={styles.codeText}>
                            {item.subject_code}
                          </P12>
                        </span>
                      )}
                    </div>
                    <P12 className={styles.contextLine}>
                      {item.class_name} • {item.session_name} • {item.term_name}
                    </P12>
                  </div>

                  <div className={styles.badgesColumn}>
                    {isActivityLoading && !suspension ? (
                      <span className={styles.badgeNeutral}>
                        <P12B className={styles.badgeText}>Checking...</P12B>
                      </span>
                    ) : suspension?.is_suspended === true ? (
                      <span className={styles.badgeSuspended}>
                        <P12B className={styles.badgeText}>
                          Score Entry Suspended
                        </P12B>
                      </span>
                    ) : suspension?.is_suspended === false ? (
                      <span className={styles.badgeOpen}>
                        <P12B className={styles.badgeText}>Entry Open</P12B>
                      </span>
                    ) : (
                      <span className={styles.badgeNeutral}>
                        <P12B className={styles.badgeText}>Status Unknown</P12B>
                      </span>
                    )}
                  </div>
                </div>

                {suspension?.is_suspended && suspension.reason && (
                  <P12 className={styles.suspensionReason}>
                    Lock note: {suspension.reason}
                  </P12>
                )}

                <div className={styles.progressSection}>
                  <div className={styles.progressHeader}>
                    <P12 className={styles.progressLabel}>
                      Score Sheet Completion
                    </P12>
                    {isActivityLoading && !prog ? (
                      <P12 className={styles.progressMetric}>
                        Loading sheet...
                      </P12>
                    ) : hasProgress ? (
                      <P12B className={styles.progressMetric}>
                        {prog.entered}/{prog.total} students ({percent}%)
                      </P12B>
                    ) : prog?.error ? (
                      <P12 className={styles.progressUnavailable}>
                        {prog.error}
                      </P12>
                    ) : (
                      <P12 className={styles.progressUnavailable}>
                        Pending check
                      </P12>
                    )}
                  </div>

                  <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-valuenow={hasProgress ? percent : 0}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${item.subject_name} score entry progress`}
                  >
                    <div
                      className={styles.progressFill}
                      style={{ width: `${hasProgress ? percent : 0}%` }}
                    />
                  </div>
                </div>

                {canOpenScores && (
                  <div className={styles.itemFooter}>
                    <P12 className={styles.footerNote}>
                      {hasProgress
                        ? prog.pending > 0
                          ? `${prog.pending} student score(s) still missing`
                          : prog.total > 0
                            ? "All enrolled students have recorded scores"
                            : "No active student placements found in class"
                        : "Open the score sheet to inspect and record grades"}
                    </P12>
                    <Link
                      to={buildScoreSheetUrl(item)}
                      className={styles.scoreLink}
                    >
                      <P12B className={styles.scoreLinkText}>
                        {suspension?.is_suspended
                          ? "View Score Sheet →"
                          : "Enter Scores →"}
                      </P12B>
                    </Link>
                  </div>
                )}
              </article>
            );
          })}

          {truncatedOfferings && (
            <P12 className={styles.truncatedNote}>
              Showing live score-sheet progress for your first assigned classes;{" "}
              <Link to="/dashboard/my-assignments" className={styles.inlineLink}>
                view all assignments
              </Link>{" "}
              or{" "}
              <Link to="/dashboard/scores" className={styles.inlineLink}>
                open Score Entry
              </Link>
              .
            </P12>
          )}
        </div>
      )}
    </section>
  );
}

export default TeacherSubjectTasksCard;
