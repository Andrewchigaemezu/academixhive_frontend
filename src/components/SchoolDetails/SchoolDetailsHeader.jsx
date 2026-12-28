import { Link } from "react-router-dom";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./SchoolDetailsHeader.module.css";

function SchoolDetailsHeader({
  school,
  isSelectedWorkspace = false,
  isMutating = false,
  onToggleWorkspace,
  onRequestStatusToggle,
}) {
  const isActiveSchool = school?.is_active !== false;

  return (
    <header className={styles.headerCard}>
      <div className={styles.topRow}>
        <Link to="/dashboard/schools" className={styles.backLink}>
          <span aria-hidden="true">←</span>
          <P12B className={styles.backLinkText}>Back to School Directory</P12B>
        </Link>

        <span
          className={`${styles.statusBadge} ${
            isActiveSchool ? styles.statusActive : styles.statusInactive
          }`}
        >
          <P12B className={styles.statusText}>
            {isActiveSchool ? "Active" : "Inactive"}
          </P12B>
        </span>
      </div>

      <div className={styles.mainRow}>
        <div className={styles.titleBlock}>
          <H2B className={styles.schoolTitle}>{school?.name}</H2B>
          <P12 className={styles.subtitle}>
            {school?.email} {school?.phone ? `• ${school.phone}` : ""}
          </P12>
        </div>

        <div className={styles.actions}>
          {typeof onToggleWorkspace === "function" && (
            <Button
              type="button"
              variant="secondary"
              disabled={isMutating}
              onClick={onToggleWorkspace}
              aria-pressed={isSelectedWorkspace}
              className={styles.actionBtn}
            >
              {isSelectedWorkspace ? "Selected Workspace" : "Set Active Workspace"}
            </Button>
          )}

          <Button
            type="button"
            variant="primary"
            isLoading={isMutating}
            loadingText={isActiveSchool ? "Deactivating..." : "Activating..."}
            onClick={onRequestStatusToggle}
            className={`${styles.actionBtn} ${
              isActiveSchool ? styles.deactivateBtn : styles.activateBtn
            }`}
          >
            {isActiveSchool ? "Deactivate School" : "Activate School"}
          </Button>
        </div>
      </div>
    </header>
  );
}

export default SchoolDetailsHeader;
