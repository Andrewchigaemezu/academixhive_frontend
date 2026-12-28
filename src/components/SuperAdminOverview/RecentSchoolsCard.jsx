import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./RecentSchoolsCard.module.css";

function RecentSchoolsCard({
  schools = [],
  schoolsAvailable = true,
  activeSchool = null,
  onSelectSchool = null,
  isLoading = false,
}) {
  const recentSchools = Array.isArray(schools)
    ? [...schools].sort((a, b) => (b?.id ?? 0) - (a?.id ?? 0)).slice(0, 5)
    : [];

  return (
    <section className={styles.card} aria-labelledby="recent-schools-heading">
      <div className={styles.header}>
        <div className={styles.headerText}>
          <H4B id="recent-schools-heading" className={styles.title}>
            Registered Schools
          </H4B>
          <P12 className={styles.subtitle}>
            Latest schools on the platform (registration timestamps are not exposed by the
            school summary endpoint).
          </P12>
        </div>

        <span className={styles.countPill}>
          <P12B className={styles.countText}>
            {schoolsAvailable ? `${schools.length} total` : "Unavailable"}
          </P12B>
        </span>
      </div>

      {isLoading && recentSchools.length === 0 ? (
        <div className={styles.skeletonList} aria-label="Loading schools">
          {[1, 2, 3].map((row) => (
            <div key={row} className={styles.skeletonRow} />
          ))}
        </div>
      ) : !schoolsAvailable ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>Schools list could not be loaded</P14B>
          <P12 className={styles.emptyBody}>
            Use Refresh Platform Overview to retry loading schools from the backend.
          </P12>
        </div>
      ) : recentSchools.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>No schools registered yet</P14B>
          <P12 className={styles.emptyBody}>
            Once schools are created or registration applications are approved, they will
            appear here automatically.
          </P12>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  <P12B className={styles.thText}>School</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thText}>Email</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thText}>Status</P12B>
                </th>
                <th scope="col" className={styles.actionCol}>
                  <P12B className={styles.thText}>Workspace</P12B>
                </th>
              </tr>
            </thead>
            <tbody>
              {recentSchools.map((school) => {
                const isActiveSchool = school.is_active !== false;
                const isSelectedWorkspace = activeSchool?.id === school.id;

                return (
                  <tr key={school.id} className={styles.row}>
                    <td>
                      <Link to={`/dashboard/schools/${school.id}`} className={styles.schoolLink}>
                        <P14B className={styles.schoolName}>{school.name}</P14B>
                      </Link>
                    </td>
                    <td>
                      <P14 className={styles.schoolEmail}>{school.email}</P14>
                    </td>
                    <td>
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
                    <td className={styles.actionCol}>
                      <button
                        type="button"
                        onClick={() =>
                          typeof onSelectSchool === "function" && onSelectSchool(school)
                        }
                        disabled={typeof onSelectSchool !== "function"}
                        aria-pressed={isSelectedWorkspace}
                        className={`${styles.workspaceButton} ${
                          isSelectedWorkspace ? styles.workspaceButtonSelected : ""
                        }`}
                      >
                        <P12B className={styles.workspaceButtonText}>
                          {isSelectedWorkspace ? "Selected" : "Set Active"}
                        </P12B>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className={styles.footerNote}>
        <P12 className={styles.footerText}>
          Select a school above or from the top workspace switcher.
        </P12>
        <Link to="/dashboard/schools" className={styles.directoryLink}>
          <P12B className={styles.directoryLinkText}>Open School Directory →</P12B>
        </Link>
      </div>
    </section>
  );
}

export default RecentSchoolsCard;
