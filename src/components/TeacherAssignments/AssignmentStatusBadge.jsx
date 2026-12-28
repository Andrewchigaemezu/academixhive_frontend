import P12B from "../../utilities/P12";
import styles from "./AssignmentStatusBadge.module.css";

export function AssignmentStatusBadge({ isActive = true }) {
  const active = isActive !== false;
  return (
    <span
      className={`${styles.badge} ${
        active ? styles.statusActive : styles.statusInactive
      }`}
    >
      <P12B className={styles.badgeText}>{active ? "Active" : "Inactive"}</P12B>
    </span>
  );
}

export function PortfolioBadge({ isPortfolio = false }) {
  return (
    <span
      className={`${styles.badge} ${
        isPortfolio ? styles.portfolioPrimary : styles.portfolioStandard
      }`}
    >
      <P12B className={styles.badgeText}>
        {isPortfolio ? "Portfolio" : "Standard"}
      </P12B>
    </span>
  );
}

export default AssignmentStatusBadge;
