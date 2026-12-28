import { Link } from "react-router-dom";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./SchoolDirectoryTable.module.css";

function SchoolDirectoryTable({
  schools = [],
  totalOwnedSchools = 0,
  hasActiveFilters = false,
  isLoading = false,
  pendingSchoolId = null,
  onClearFilters,
  onRequestStatusToggle,
}) {
  if (isLoading && schools.length === 0) {
    return (
      <section className={styles.card} aria-label="Loading school directory">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      </section>
    );
  }

  if (totalOwnedSchools === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No schools found</P14B>
          <P14 className={styles.emptyBody}>
            There are currently no registered schools associated with your platform
            administrator account.
          </P14>
        </div>
      </section>
    );
  }

  if (schools.length === 0 && hasActiveFilters) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No matching schools</P14B>
          <P14 className={styles.emptyBody}>
            No schools match your current search or status filter criteria.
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
    <section className={styles.card} aria-label="Registered schools table">
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <P12B className={styles.thLabel}>School Name</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Email</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Phone</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Address</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Status</P12B>
              </th>
              <th scope="col" className={styles.actionsHeader}>
                <P12B className={styles.thLabel}>Actions</P12B>
              </th>
            </tr>
          </thead>
          <tbody>
            {schools.map((school) => {
              const isActiveSchool = school.is_active !== false;
              const isPendingMutation = pendingSchoolId === school.id;

              return (
                <tr key={school.id} className={styles.row}>
                  <td data-label="School Name">
                    <Link
                      to={`/dashboard/schools/${school.id}`}
                      className={styles.nameLink}
                    >
                      <P14B className={styles.schoolName}>{school.name}</P14B>
                    </Link>
                  </td>
                  <td data-label="Email">
                    <P14 className={styles.cellText}>{school.email}</P14>
                  </td>
                  <td data-label="Phone">
                    <P14 className={styles.cellText}>{school.phone || "—"}</P14>
                  </td>
                  <td data-label="Address">
                    <P14 className={styles.addressText}>{school.address || "—"}</P14>
                  </td>
                  <td data-label="Status">
                    <span
                      className={`${styles.statusBadge} ${
                        isActiveSchool ? styles.statusActive : styles.statusInactive
                      }`}
                    >
                      <P12B className={styles.statusText}>
                        {isActiveSchool ? "Active" : "Inactive"}
                      </P12B>
                    </span>
                  </td>
                  <td data-label="Actions" className={styles.actionsCell}>
                    <div className={styles.actionGroup}>
                      <Link
                        to={`/dashboard/schools/${school.id}`}
                        className={styles.detailsLink}
                      >
                        <P12B className={styles.detailsLinkText}>View Details</P12B>
                      </Link>
                      <button
                        type="button"
                        disabled={pendingSchoolId !== null}
                        onClick={() => onRequestStatusToggle(school)}
                        className={`${styles.toggleBtn} ${
                          isActiveSchool
                            ? styles.deactivateBtn
                            : styles.reactivateBtn
                        }`}
                      >
                        <P12B className={styles.toggleBtnText}>
                          {isPendingMutation
                            ? isActiveSchool
                              ? "Deactivating..."
                              : "Activating..."
                            : isActiveSchool
                              ? "Deactivate"
                              : "Activate"}
                        </P12B>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.noteBar}>
        <P12 className={styles.noteText}>
          Registration timestamps are not included in the school directory endpoint; inspect a
          school’s details page to view linked registration records when available.
        </P12>
      </div>
    </section>
  );
}

export default SchoolDirectoryTable;
