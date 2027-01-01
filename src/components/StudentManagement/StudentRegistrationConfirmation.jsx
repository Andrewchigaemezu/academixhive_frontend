import { Link } from "react-router-dom";
import { formatStudentFullName } from "../../api/studentsApi";
import { H4B } from "../../utilities/H4";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import StudentStatusBadge from "./StudentStatusBadge";
import styles from "./StudentRegistrationConfirmation.module.css";

function StudentRegistrationConfirmation({
  student = null,
  placement = null,
  canViewStudents = false,
  studentProfileUrl = "",
  backToClassUrl = "",
  backToClassLabel = "Back to Class Details",
  onRegisterAnother,
  onDismiss,
}) {
  if (!student) {
    return null;
  }

  const fullName = formatStudentFullName(student) || "Registered Student";
  const isActive = student.is_active !== false;

  return (
    <section
      className={styles.card}
      role="status"
      aria-live="polite"
      aria-labelledby="student-registration-success-heading"
    >
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <div className={styles.badgeRow}>
            <span className={styles.successPill}>
              <P12B className={styles.successPillText}>
                Registration Complete
              </P12B>
            </span>
            <StudentStatusBadge isActive={isActive} />
          </div>

          <H4B
            id="student-registration-success-heading"
            className={styles.heading}
          >
            {fullName} has been registered
          </H4B>

          <P14 className={styles.subtitle}>
            Enrollment and initial term placement were saved. The form below is
            already cleared and ready if you want to register another student.
          </P14>
        </div>
      </div>

      <dl className={styles.summaryGrid}>
        <div className={styles.summaryItem}>
          <dt>
            <P12B className={styles.summaryLabel}>Full Name</P12B>
          </dt>
          <dd>
            <P14B className={styles.summaryValue}>{fullName}</P14B>
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>
            <P12B className={styles.summaryLabel}>Registration Number</P12B>
          </dt>
          <dd>
            <P14B className={styles.summaryValue}>
              {student.registration_number || "—"}
            </P14B>
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>
            <P12B className={styles.summaryLabel}>Academic Session</P12B>
          </dt>
          <dd>
            <P14 className={styles.summaryText}>
              {placement?.sessionLabel || "—"}
            </P14>
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>
            <P12B className={styles.summaryLabel}>Academic Term</P12B>
          </dt>
          <dd>
            <P14 className={styles.summaryText}>
              {placement?.termLabel || "—"}
            </P14>
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>
            <P12B className={styles.summaryLabel}>Class</P12B>
          </dt>
          <dd>
            <P14B className={styles.summaryValue}>
              {placement?.classLabel || "—"}
            </P14B>
          </dd>
        </div>
      </dl>

      <div className={styles.actions}>
        <div className={styles.primaryActions}>
          {typeof onRegisterAnother === "function" && (
            <Button
              type="button"
              variant="primary"
              onClick={onRegisterAnother}
              className={styles.actionBtn}
            >
              Register Another Student
            </Button>
          )}

          {backToClassUrl && (
            <Link to={backToClassUrl} className={styles.viewDetailsLink}>
              <P12B className={styles.viewDetailsText}>
                {backToClassLabel}
              </P12B>
            </Link>
          )}

          {canViewStudents && student.id && (
            <Link
              to={studentProfileUrl || `/dashboard/students/${student.id}`}
              className={styles.viewDetailsLink}
            >
              <P12B className={styles.viewDetailsText}>
                View Student Details
              </P12B>
            </Link>
          )}
        </div>

        {typeof onDismiss === "function" && (
          <Button
            type="button"
            variant="secondary"
            onClick={onDismiss}
            className={styles.dismissBtn}
          >
            Dismiss
          </Button>
        )}
      </div>
    </section>
  );
}

export default StudentRegistrationConfirmation;
