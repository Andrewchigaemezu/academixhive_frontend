import { Link } from "react-router-dom";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import { AssignmentStatusBadge } from "../TeacherAssignments/AssignmentStatusBadge";
import styles from "./MyClassesOverview.module.css";

function MyClassesOverview({
  isTeacher = false,
  user = null,
  school = null,
  formAssignments = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  onRetry = null,
}) {
  const safeAssignments = Array.isArray(formAssignments)
    ? formAssignments
    : [];
  const schoolName =
    school?.name ||
    user?.school?.name ||
    (user?.school_id ? `School #${user.school_id}` : "Assigned School");

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerTop}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>
                  Form Teacher Portal
                </P12B>
              </span>
              {schoolName && (
                <span className={styles.schoolBadge}>
                  <P12B className={styles.schoolBadgeText}>{schoolName}</P12B>
                </span>
              )}
              <span className={styles.countBadge}>
                <P12B className={styles.countBadgeText}>
                  {safeAssignments.length} Active Form Class
                  {safeAssignments.length === 1 ? "" : "es"}
                </P12B>
              </span>
            </div>

            <H2B className={styles.heading}>My Classes</H2B>
            <P14 className={styles.subtitle}>
              Open your assigned form classes to view current class rosters and
              register students directly within each fixed class, term, and
              session context.
            </P14>
          </div>

          {typeof onRetry === "function" && isTeacher && (
            <Button
              type="button"
              variant="secondary"
              isLoading={isRefreshing}
              loadingText="Refreshing..."
              onClick={onRetry}
              className={styles.refreshBtn}
            >
              Refresh Classes
            </Button>
          )}
        </div>
      </header>

      {!isTeacher ? (
        <div className={styles.stateCard}>
          <FormError
            variant="error"
            title="Teacher role required"
            message="My Classes is reserved for active school accounts holding the TEACHER role."
          />
          <div>
            <Link to="/dashboard" className={styles.backLink}>
              <P12B className={styles.backLinkText}>Return to Dashboard</P12B>
            </Link>
          </div>
        </div>
      ) : isLoading ? (
        <div className={styles.grid} aria-label="Loading assigned classes">
          {[1, 2].map((idx) => (
            <div key={idx} className={styles.skeletonCard} />
          ))}
        </div>
      ) : errorMessage ? (
        <div className={styles.stateCard}>
          <FormError
            variant="error"
            title="Unable to load your assigned classes"
            message={errorMessage}
          />
          {typeof onRetry === "function" && (
            <div>
              <Button
                type="button"
                variant="secondary"
                isLoading={isRefreshing}
                loadingText="Retrying..."
                onClick={onRetry}
              >
                Retry
              </Button>
            </div>
          )}
        </div>
      ) : safeAssignments.length === 0 ? (
        <section className={styles.emptyCard} aria-label="No active form classes">
          <H4B className={styles.emptyTitle}>
            No active Form Teacher class assignments
          </H4B>
          <P14 className={styles.emptyBody}>
            You do not currently have an active Form Teacher assignment for any
            class. Subject teacher assignments alone do not grant class roster
            or student registration access.
          </P14>
          <div className={styles.emptyActions}>
            <Link to="/dashboard/my-assignments" className={styles.secondaryBtn}>
              <P12B className={styles.secondaryBtnText}>
                View My Teaching Assignments →
              </P12B>
            </Link>
            <Link to="/dashboard" className={styles.backLink}>
              <P12B className={styles.backLinkText}>Return to Dashboard</P12B>
            </Link>
          </div>
        </section>
      ) : (
        <section className={styles.grid} aria-label="Assigned form classes">
          {safeAssignments.map((item) => (
            <article key={item.assignment_id} className={styles.classCard}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleGroup}>
                  <H4B className={styles.classTitle}>{item.class_name}</H4B>
                  {(item.class_level || item.arm) && (
                    <P12 className={styles.levelArm}>
                      {item.class_level || "Class"}
                      {item.arm ? ` • Arm ${item.arm}` : ""}
                    </P12>
                  )}
                </div>
                <AssignmentStatusBadge isActive={item.is_active !== false} />
              </div>

              <dl className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <dt>
                    <P12B className={styles.metaLabel}>School</P12B>
                  </dt>
                  <dd>
                    <P14 className={styles.metaValue}>{schoolName}</P14>
                  </dd>
                </div>

                <div className={styles.metaItem}>
                  <dt>
                    <P12B className={styles.metaLabel}>Academic Session</P12B>
                  </dt>
                  <dd>
                    <P14B className={styles.metaValueStrong}>
                      {item.session_name}
                    </P14B>
                  </dd>
                </div>

                <div className={styles.metaItem}>
                  <dt>
                    <P12B className={styles.metaLabel}>Academic Term</P12B>
                  </dt>
                  <dd>
                    <P14B className={styles.metaValueStrong}>
                      {item.term_name}
                    </P14B>
                  </dd>
                </div>
              </dl>

              <div className={styles.cardFooter}>
                <Link
                  to={`/dashboard/my-classes/${item.assignment_id}`}
                  className={styles.openClassBtn}
                >
                  <P12B className={styles.openClassBtnText}>Open Class →</P12B>
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

export default MyClassesOverview;
