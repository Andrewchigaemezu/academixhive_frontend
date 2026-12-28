import { Link } from "react-router-dom";
import { formatApplicationReference } from "../../api/schoolRegistrationsApi";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./ApplicationDetailsHeader.module.css";

function getStatusBadgeClass(status) {
  switch (status) {
    case "APPROVED":
      return styles.statusApproved;
    case "REJECTED":
      return styles.statusRejected;
    case "PENDING":
    default:
      return styles.statusPending;
  }
}

function ApplicationDetailsHeader({
  application,
  isMutating = false,
  onRequestApprove,
  onRequestReject,
  onRequestResend,
}) {
  const refCode = formatApplicationReference(application?.id);
  const status = application?.status || "PENDING";
  const isPending = status === "PENDING";
  const isApproved = status === "APPROVED";

  return (
    <header className={styles.headerCard}>
      <div className={styles.topRow}>
        <Link to="/dashboard/applications" className={styles.backLink}>
          <span aria-hidden="true">←</span>
          <P12B className={styles.backLinkText}>Back to Applications</P12B>
        </Link>

        <div className={styles.badges}>
          <span className={styles.refPill}>
            <P12B className={styles.refText}>{refCode}</P12B>
          </span>
          <span className={`${styles.statusBadge} ${getStatusBadgeClass(status)}`}>
            <P12B className={styles.statusText}>{status}</P12B>
          </span>
        </div>
      </div>

      <div className={styles.mainRow}>
        <div className={styles.titleBlock}>
          <H2B className={styles.schoolTitle}>{application?.school_name}</H2B>
          <P12 className={styles.subtitle}>
            Submitted by {application?.applicant_name} ({application?.applicant_email})
          </P12>
        </div>

        <div className={styles.actions}>
          {isPending && (
            <>
              <Button
                type="button"
                variant="secondary"
                disabled={isMutating}
                onClick={onRequestReject}
                className={`${styles.actionBtn} ${styles.rejectBtn}`}
              >
                Reject Application
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={isMutating}
                loadingText="Processing..."
                onClick={onRequestApprove}
                className={`${styles.actionBtn} ${styles.approveBtn}`}
              >
                Approve & Provision School
              </Button>
            </>
          )}

          {isApproved && (
            <>
              {application?.created_school_id && (
                <Link
                  to={`/dashboard/schools/${application.created_school_id}`}
                  className={styles.schoolLinkBtn}
                >
                  <P12B className={styles.schoolLinkText}>
                    View Provisioned School →
                  </P12B>
                </Link>
              )}
              <Button
                type="button"
                variant="secondary"
                isLoading={isMutating}
                loadingText="Resending..."
                onClick={onRequestResend}
                className={styles.actionBtn}
              >
                Resend Credentials
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default ApplicationDetailsHeader;
