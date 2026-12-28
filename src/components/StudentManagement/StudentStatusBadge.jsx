import P12B from "../../utilities/P12";
import styles from "./StudentStatusBadge.module.css";

function StudentStatusBadge({ isActive = true }) {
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

export default StudentStatusBadge;
