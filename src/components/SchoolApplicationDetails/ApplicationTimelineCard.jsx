import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./ApplicationTimelineCard.module.css";

function formatDateTime(isoValue) {
  if (!isoValue) {
    return "Timestamp unavailable";
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return "Timestamp unavailable";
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

function buildMilestones(application) {
  if (!application) {
    return [];
  }

  const milestones = [
    {
      id: "submitted",
      title: "Application Submitted",
      actor: `${application.applicant_name} (${application.applicant_email})`,
      timestamp: application.created_at,
      note: `Submitted registration application for ${application.school_name}.`,
      tone: "pending",
    },
  ];

  if (application.status === "APPROVED" && application.reviewed_at) {
    milestones.push({
      id: "approved",
      title: "Application Approved & School Provisioned",
      actor: application.reviewed_by_user_id
        ? `Administrator #${application.reviewed_by_user_id}`
        : "Platform Administrator",
      timestamp: application.reviewed_at,
      note: application.created_school_id
        ? `Created School ID #${application.created_school_id} and Principal ${
            application.created_principal_name || "account"
          }.`
        : "Application approved.",
      tone: "approved",
    });
  }

  if (application.status === "REJECTED" && application.reviewed_at) {
    milestones.push({
      id: "rejected",
      title: "Application Rejected",
      actor: application.reviewed_by_user_id
        ? `Administrator #${application.reviewed_by_user_id}`
        : "Platform Administrator",
      timestamp: application.reviewed_at,
      note: application.rejection_reason || "Application rejected.",
      tone: "rejected",
    });
  }

  if (
    application.status === "APPROVED" &&
    application.credential_email_sent &&
    application.credential_email_sent_at
  ) {
    milestones.push({
      id: "credentials_sent",
      title: "Principal Credentials Dispatched",
      actor: "AcademixHive Email Service",
      timestamp: application.credential_email_sent_at,
      note: `Temporary credentials delivered to ${application.applicant_email}.`,
      tone: "approved",
    });
  }

  return milestones;
}

function ApplicationTimelineCard({ application }) {
  const milestones = buildMilestones(application);

  return (
    <section className={styles.card} aria-labelledby="app-timeline-heading">
      <div className={styles.header}>
        <H4B id="app-timeline-heading" className={styles.title}>
          Application Lifecycle Milestones
        </H4B>
        <P12 className={styles.subtitle}>
          Chronological milestones recorded on the application record.
        </P12>
      </div>

      <ol className={styles.timeline}>
        {milestones.map((item) => (
          <li key={item.id} className={styles.timelineItem}>
            <span
              className={`${styles.dot} ${
                item.tone === "approved"
                  ? styles.dotApproved
                  : item.tone === "rejected"
                    ? styles.dotRejected
                    : styles.dotPending
              }`}
              aria-hidden="true"
            />
            <div className={styles.itemBody}>
              <div className={styles.itemTop}>
                <P14B className={styles.itemTitle}>{item.title}</P14B>
                <P12B className={styles.itemDate}>
                  {formatDateTime(item.timestamp)}
                </P12B>
              </div>
              <P12 className={styles.itemActor}>Actor: {item.actor}</P12>
              <P14 className={styles.itemNote}>{item.note}</P14>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default ApplicationTimelineCard;
