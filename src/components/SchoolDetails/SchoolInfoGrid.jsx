import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./SchoolInfoGrid.module.css";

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

function DetailField({ label, value }) {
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

function SchoolInfoGrid({
  school,
  ownerUser = null,
  registration = null,
  isSelectedWorkspace = false,
}) {
  const isActiveSchool = school?.is_active !== false;
  const ownerName = ownerUser?.full_name || ownerUser?.fullName || "Platform Super Admin";
  const ownerEmail = ownerUser?.email || "Authenticated owner";

  return (
    <div className={styles.grid}>
      <section className={styles.card} aria-labelledby="identity-contact-heading">
        <H4B id="identity-contact-heading" className={styles.cardTitle}>
          Identity & Contact Details
        </H4B>
        <dl className={styles.detailList}>
          <DetailField label="School Name" value={school?.name} />
          <DetailField label="Official Email" value={school?.email} />
          <DetailField label="Phone Number" value={school?.phone} />
          <DetailField label="Physical Address" value={school?.address} />
          <DetailField
            label="Operational Status"
            value={
              isActiveSchool
                ? "Active — portal access enabled"
                : "Inactive — portal access suspended"
            }
          />
        </dl>
      </section>

      <div className={styles.sideStack}>
        <section className={styles.card} aria-labelledby="ownership-heading">
          <H4B id="ownership-heading" className={styles.cardTitle}>
            Ownership Information
          </H4B>
          <dl className={styles.detailList}>
            <DetailField label="Platform Owner" value={ownerName} />
            <DetailField label="Owner Email" value={ownerEmail} />
            <DetailField
              label="Access Control"
              value="Verified owner (SUPER_ADMIN)"
            />
            <DetailField
              label="Workspace Context"
              value={
                isSelectedWorkspace
                  ? "Currently active in TopNav workspace"
                  : "Not selected as active workspace"
              }
            />
          </dl>
        </section>

        <section className={styles.card} aria-labelledby="registration-heading">
          <H4B id="registration-heading" className={styles.cardTitle}>
            Registration Information
          </H4B>

          {registration ? (
            <dl className={styles.detailList}>
              <DetailField
                label="Application Status"
                value={registration.status}
              />
              <DetailField
                label="Submitted Date"
                value={formatDateTime(registration.created_at)}
              />
              <DetailField
                label="Approved Date"
                value={formatDateTime(registration.reviewed_at)}
              />
              <DetailField
                label="Applicant Name"
                value={registration.applicant_name}
              />
              <DetailField
                label="Provisioned Principal"
                value={registration.created_principal_name || "Not listed"}
              />
            </dl>
          ) : (
            <div className={styles.infoNote}>
              <P14 className={styles.infoNoteText}>
                No linked registration application record is available for this school.
                It may have been provisioned directly outside the public application
                workflow.
              </P14>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default SchoolInfoGrid;
