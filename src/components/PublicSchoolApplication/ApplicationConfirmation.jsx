import { Link } from "react-router-dom";
import { formatApplicationReference } from "../../api/schoolRegistrationsApi";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ApplicationConfirmation.module.css";

function formatSubmittedDate(isoValue) {
  if (!isoValue) {
    return "Just now";
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return "Just now";
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

function ApplicationConfirmation({ application, onReset }) {
  const reference = formatApplicationReference(application?.id);
  const isApproved = application?.status === "APPROVED";

  return (
    <div className={styles.container}>
      <FormError
        variant="success"
        title={
          isApproved
            ? "School Registered & Approved"
            : "Application Submitted Successfully"
        }
        message={
          isApproved
            ? "Your school has been registered using the supplied access code. Temporary administrator credentials have been emailed to your applicant address."
            : "Your school application is queued for review by the AcademixHive platform administrator. Save your reference number below."
        }
      />

      <dl className={styles.summaryCard}>
        <div className={styles.summaryRow}>
          <dt>
            <P12 className={styles.label}>Application Reference</P12>
          </dt>
          <dd className={styles.dd}>
            <P14B className={styles.reference}>{reference}</P14B>
          </dd>
        </div>

        <div className={styles.summaryRow}>
          <dt>
            <P12 className={styles.label}>Current Status</P12>
          </dt>
          <dd className={styles.dd}>
            <span
              className={`${styles.statusBadge} ${
                isApproved ? styles.statusApproved : styles.statusPending
              }`}
            >
              <P12B className={styles.statusText}>
                {application?.status || "PENDING"}
              </P12B>
            </span>
          </dd>
        </div>

        <div className={styles.summaryRow}>
          <dt>
            <P12 className={styles.label}>School Name</P12>
          </dt>
          <dd className={styles.dd}>
            <P14B className={styles.value}>{application?.school_name}</P14B>
          </dd>
        </div>

        <div className={styles.summaryRow}>
          <dt>
            <P12 className={styles.label}>School Email</P12>
          </dt>
          <dd className={styles.dd}>
            <P14 className={styles.value}>{application?.school_email}</P14>
          </dd>
        </div>

        <div className={styles.summaryRow}>
          <dt>
            <P12 className={styles.label}>Applicant</P12>
          </dt>
          <dd className={styles.dd}>
            <P14 className={styles.value}>
              {application?.applicant_name} ({application?.applicant_email})
            </P14>
          </dd>
        </div>

        <div className={styles.summaryRow}>
          <dt>
            <P12 className={styles.label}>Submitted On</P12>
          </dt>
          <dd className={styles.dd}>
            <P14 className={styles.value}>
              {formatSubmittedDate(application?.created_at)}
            </P14>
          </dd>
        </div>
      </dl>

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onReset}>
          Submit Another Application
        </Button>

        <Link to="/login" className={styles.loginLink}>
          <P14B className={styles.loginLinkText}>Go to Sign In</P14B>
        </Link>
      </div>
    </div>
  );
}

export default ApplicationConfirmation;
