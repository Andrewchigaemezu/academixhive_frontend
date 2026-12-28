import { Link } from "react-router-dom";
import { formatApplicationReference } from "../../api/schoolRegistrationsApi";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./SchoolApplicationsTable.module.css";

function formatDate(isoValue) {
  if (!isoValue) {
    return "—";
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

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

function SchoolApplicationsTable({
  applications = [],
  totalServerItems = 0,
  hasSearchQuery = false,
  hasStatusFilter = false,
  isLoading = false,
  onClearFilters,
}) {
  if (isLoading && applications.length === 0) {
    return (
      <section className={styles.card} aria-label="Loading school applications">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      </section>
    );
  }

  if (totalServerItems === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No school applications found</P14B>
          <P14 className={styles.emptyBody}>
            {hasStatusFilter
              ? "No school applications currently match the selected status filter."
              : "No school onboarding applications have been submitted yet."}
          </P14>
          {hasStatusFilter && typeof onClearFilters === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onClearFilters}
              className={styles.emptyResetBtn}
            >
              Show All Applications
            </Button>
          )}
        </div>
      </section>
    );
  }

  if (applications.length === 0 && hasSearchQuery) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>
            No matches on this page
          </P14B>
          <P14 className={styles.emptyBody}>
            Your search text did not match any applications loaded on this page. Clear
            the search or try another page.
          </P14>
          {typeof onClearFilters === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onClearFilters}
              className={styles.emptyResetBtn}
            >
              Reset Filters
            </Button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={styles.card} aria-label="School applications table">
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <P12B className={styles.thLabel}>Reference</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>School Name</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>School Email</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Applicant</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Submitted</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Status</P12B>
              </th>
              <th scope="col" className={styles.actionsHeader}>
                <P12B className={styles.thLabel}>Action</P12B>
              </th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => {
              const refCode = formatApplicationReference(app.id);
              const detailPath = `/dashboard/applications/${app.id}`;

              return (
                <tr key={app.id} className={styles.row}>
                  <td>
                    <Link to={detailPath} className={styles.refLink}>
                      <P12B className={styles.refCode}>{refCode}</P12B>
                    </Link>
                  </td>
                  <td>
                    <Link to={detailPath} className={styles.nameLink}>
                      <P14B className={styles.schoolName}>{app.school_name}</P14B>
                    </Link>
                  </td>
                  <td>
                    <P14 className={styles.cellText}>{app.school_email}</P14>
                  </td>
                  <td>
                    <P14 className={styles.cellText}>
                      {app.applicant_name}
                    </P14>
                  </td>
                  <td>
                    <P14 className={styles.cellText}>
                      {formatDate(app.created_at)}
                    </P14>
                  </td>
                  <td>
                    <span
                      className={`${styles.statusBadge} ${getStatusBadgeClass(
                        app.status
                      )}`}
                    >
                      <P12B className={styles.statusText}>{app.status}</P12B>
                    </span>
                  </td>
                  <td className={styles.actionsCell}>
                    <Link to={detailPath} className={styles.reviewLink}>
                      <P12B className={styles.reviewLinkText}>
                        {app.status === "PENDING" ? "Review" : "View Details"}
                      </P12B>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.noteBar}>
        <P12 className={styles.noteText}>
          Status filtering and pagination run server-side; search filters applications loaded on
          the active page.
        </P12>
      </div>
    </section>
  );
}

export default SchoolApplicationsTable;
