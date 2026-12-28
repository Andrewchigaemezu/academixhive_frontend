import { Link } from "react-router-dom";
import { formatApplicationReference } from "../../api/schoolRegistrationsApi";
import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./ApplicationInfoGrid.module.css";

function formatDateTime(isoValue) {
  if (!isoValue) {
    return "Not available";
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return "Not available";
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

function DetailRow({ label, value }) {
  return (
    <div className={styles.fieldRow}>
      <dt>
        <P12 className={styles.fieldLabel}>{label}</P12>
      </dt>
      <dd className={styles.fieldDd}>
        <P14B className={styles.fieldValue}>{value || "—"}</P14B>
      </dd>
    </div>
  );
}

function ApplicationInfoGrid({ application }) {
  const isApproved = application?.status === "APPROVED";
  const isRejected = application?.status === "REJECTED";

  return (
    <div className={styles.grid}>
      <section className={styles.card} aria-labelledby="app-school-info-heading">
        <H4B id="app-school-info-heading" className={styles.cardTitle}>
          School & Applicant Details
        </H4B>

        <div className={styles.subGroup}>
          <P12 className={styles.groupCaption}>Proposed School</P12>
          <dl className={styles.detailList}>
            <DetailRow label="School Name" value={application?.school_name} />
            <DetailRow label="Official Email" value={application?.school_email} />
            <DetailRow label="School Phone" value={application?.school_phone} />
            <DetailRow label="Physical Address" value={application?.school_address} />
          </dl>
        </div>

        <div className={styles.divider} />

        <div className={styles.subGroup}>
          <P12 className={styles.groupCaption}>Primary Applicant</P12>
          <dl className={styles.detailList}>
            <DetailRow label="Applicant Name" value={application?.applicant_name} />
            <DetailRow label="Applicant Email" value={application?.applicant_email} />
            <DetailRow label="Applicant Phone" value={application?.applicant_phone} />
            <DetailRow
              label="Application Reference"
              value={formatApplicationReference(application?.id)}
            />
            <DetailRow
              label="Submitted At"
              value={formatDateTime(application?.created_at)}
            />
          </dl>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="app-review-heading">
        <H4B id="app-review-heading" className={styles.cardTitle}>
          Review & Provisioning Outcome
        </H4B>

        <dl className={styles.detailList}>
          <DetailRow label="Current Status" value={application?.status} />
          <DetailRow
            label="Reviewed By User ID"
            value={
              application?.reviewed_by_user_id
                ? `Administrator #${application.reviewed_by_user_id}`
                : "Pending administrator review"
            }
          />
          <DetailRow
            label="Reviewed At"
            value={
              application?.reviewed_at
                ? formatDateTime(application.reviewed_at)
                : "Not reviewed yet"
            }
          />

          {isRejected && (
            <DetailRow
              label="Rejection Reason"
              value={application?.rejection_reason}
            />
          )}

          {isApproved && (
            <>
              <div className={styles.fieldRow}>
                <dt>
                  <P12 className={styles.fieldLabel}>Provisioned School</P12>
                </dt>
                <dd className={styles.fieldDd}>
                  {application?.created_school_id ? (
                    <Link
                      to={`/dashboard/schools/${application.created_school_id}`}
                      className={styles.entityLink}
                    >
                      <P14B className={styles.entityLinkText}>
                        {application?.created_school_name ||
                          `School #${application.created_school_id}`}{" "}
                        →
                      </P14B>
                    </Link>
                  ) : (
                    <P14B className={styles.fieldValue}>Not linked</P14B>
                  )}
                </dd>
              </div>

              <DetailRow
                label="Provisioned Principal"
                value={
                  application?.created_principal_name ||
                  (application?.created_principal_id
                    ? `User #${application.created_principal_id}`
                    : "Not available")
                }
              />

              <DetailRow
                label="Credential Email Delivery"
                value={
                  application?.credential_email_sent
                    ? `Delivered (${formatDateTime(
                        application?.credential_email_sent_at
                      )})`
                    : application?.credential_email_error || "Not yet delivered"
                }
              />
            </>
          )}
        </dl>

        {!isApproved && !isRejected && (
          <div className={styles.noteBox}>
            <P14 className={styles.noteText}>
              Approving this application atomically provisions the school record and
              creates the Principal account with a temporary password.
            </P14>
          </div>
        )}
      </section>
    </div>
  );
}

export default ApplicationInfoGrid;
