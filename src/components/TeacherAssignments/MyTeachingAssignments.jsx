import { Link } from "react-router-dom";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import { AssignmentStatusBadge } from "./AssignmentStatusBadge";
import styles from "./MyTeachingAssignments.module.css";

function MyTeachingAssignments({
  isTeacher = false,
  teacher = null,
  formAssignments = [],
  subjectAssignments = [],
  errorMessage = "",
  errorStatus = null,
  isLoading = false,
  isRefreshing = false,
  onRetry,
}) {
  const safeForm = Array.isArray(formAssignments) ? formAssignments : [];
  const safeSubject = Array.isArray(subjectAssignments) ? subjectAssignments : [];

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerRow}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>
                  Teacher Workspace
                </P12B>
              </span>
              <span className={styles.readOnlyBadge}>
                <P12B className={styles.readOnlyText}>Read-Only</P12B>
              </span>
            </div>
            <H2B className={styles.heading}>My Teaching Assignments</H2B>
            <P14 className={styles.subtitle}>
              Active form teacher and subject teaching responsibilities assigned
              to your teacher account.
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
              Refresh
            </Button>
          )}
        </div>
      </header>

      {!isTeacher ? (
        <div className={styles.errorStack}>
          <FormError
            variant="error"
            title="Teacher role required"
            message="My Teaching Assignments is reserved for active school accounts holding the TEACHER role."
          />
          <div>
            <Link to="/dashboard" className={styles.backLink}>
              <P12B className={styles.backLinkText}>Return to Dashboard</P12B>
            </Link>
          </div>
        </div>
      ) : isLoading ? (
        <div className={styles.skeletonStack} aria-label="Loading my teaching assignments">
          <div className={styles.skeletonCard} />
          <div className={styles.skeletonCard} />
        </div>
      ) : errorMessage ? (
        <div className={styles.errorStack}>
          <FormError
            variant="error"
            title={
              errorStatus === 403
                ? "Teacher assignment access restricted"
                : "Unable to load teaching assignments"
            }
            message={errorMessage}
          />
          <div className={styles.errorActions}>
            <Link to="/dashboard" className={styles.backLink}>
              <P12B className={styles.backLinkText}>Return to Dashboard</P12B>
            </Link>
            {errorStatus !== 403 && (
              <Button
                type="button"
                variant="secondary"
                isLoading={isRefreshing}
                loadingText="Retrying..."
                onClick={onRetry}
                className={styles.refreshBtn}
              >
                Retry
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.content}>
          {teacher && (
            <section
              className={styles.teacherCard}
              aria-label="Teacher profile summary"
            >
              <div className={styles.teacherIdentity}>
                <P12B className={styles.teacherEyebrow}>Assigned Teacher</P12B>
                <H4B className={styles.teacherName}>{teacher.full_name}</H4B>
                <P12 className={styles.teacherEmail}>{teacher.email}</P12>
              </div>
              <div className={styles.countsRow}>
                <div className={styles.countChip}>
                  <P14B className={styles.countNum}>{safeForm.length}</P14B>
                  <P12 className={styles.countLabel}>Form Classes</P12>
                </div>
                <div className={styles.countChip}>
                  <P14B className={styles.countNum}>{safeSubject.length}</P14B>
                  <P12 className={styles.countLabel}>Subject Assignments</P12>
                </div>
              </div>
            </section>
          )}

          <section
            className={styles.sectionCard}
            aria-label="My form teacher responsibilities"
          >
            <div className={styles.sectionHeader}>
              <H4B className={styles.sectionTitle}>
                Form Teacher Responsibilities
              </H4B>
              <P12 className={styles.sectionSubtitle}>
                Classes where you serve as an active form teacher.
              </P12>
            </div>

            {safeForm.length === 0 ? (
              <div className={styles.emptyBox}>
                <P14B className={styles.emptyTitle}>
                  No active form teacher assignments
                </P14B>
                <P14 className={styles.emptyBody}>
                  You are not currently assigned as a form teacher for any class.
                </P14>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Class & Arm</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Academic Session</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Academic Term</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Status</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Action</P12B>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {safeForm.map((item) => (
                      <tr key={item.assignment_id} className={styles.row}>
                        <td>
                          <P14B className={styles.primaryCell}>
                            {item.class_name}
                          </P14B>
                        </td>
                        <td>
                          <P14 className={styles.cellText}>
                            {item.session_name}
                          </P14>
                        </td>
                        <td>
                          <P14 className={styles.cellText}>
                            {item.term_name}
                          </P14>
                        </td>
                        <td>
                          <AssignmentStatusBadge
                            isActive={item.is_active !== false}
                          />
                        </td>
                        <td>
                          {item.is_active !== false ? (
                            <Link
                              to={`/dashboard/my-classes/${item.assignment_id}`}
                              className={styles.backLink}
                            >
                              <P12B className={styles.backLinkText}>
                                Open Class →
                              </P12B>
                            </Link>
                          ) : (
                            <P12 className={styles.cellText}>—</P12>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section
            className={styles.sectionCard}
            aria-label="My subject teaching responsibilities"
          >
            <div className={styles.sectionHeader}>
              <H4B className={styles.sectionTitle}>
                Subject Teaching Responsibilities
              </H4B>
              <P12 className={styles.sectionSubtitle}>
                Active subject offerings assigned to you across classes and
                terms.
              </P12>
            </div>

            {safeSubject.length === 0 ? (
              <div className={styles.emptyBox}>
                <P14B className={styles.emptyTitle}>
                  No active subject teacher assignments
                </P14B>
                <P14 className={styles.emptyBody}>
                  You are not currently assigned to teach any class subject
                  offerings.
                </P14>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Subject</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Class & Arm</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Academic Session</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Academic Term</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Status</P12B>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {safeSubject.map((item) => (
                      <tr key={item.assignment_id} className={styles.row}>
                        <td>
                          <div className={styles.subjectCell}>
                            <P14B className={styles.primaryCell}>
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
                        </td>
                        <td>
                          <P14 className={styles.cellText}>
                            {item.class_name}
                          </P14>
                        </td>
                        <td>
                          <P14 className={styles.cellText}>
                            {item.session_name}
                          </P14>
                        </td>
                        <td>
                          <P14 className={styles.cellText}>
                            {item.term_name}
                          </P14>
                        </td>
                        <td>
                          <AssignmentStatusBadge
                            isActive={item.is_active !== false}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default MyTeachingAssignments;
