import { RESULT_RUN_STATUS_META } from "../../api/resultsApi";
import { P12B } from "../../utilities/P12";
import styles from "./RunStatusBadge.module.css";

function RunStatusBadge({
  status,
  isActive = null,
  showDescription = false,
  compact = false,
}) {
  const normalizedStatus = String(status || "").toUpperCase();
  const meta = RESULT_RUN_STATUS_META[normalizedStatus] || {
    label: status || "Unknown",
    description: "",
  };

  let statusClass = styles.statusComputed;
  if (normalizedStatus === "PUBLISHED") {
    statusClass = styles.statusPublished;
  } else if (normalizedStatus === "UNLOCKED") {
    statusClass = styles.statusUnlocked;
  } else if (normalizedStatus === "SUPERSEDED") {
    statusClass = styles.statusSuperseded;
  }

  return (
    <div className={`${styles.wrapper} ${compact ? styles.compact : ""}`}>
      <div className={styles.badges}>
        <span
          className={`${styles.pill} ${statusClass}`}
          title={meta.description || undefined}
        >
          <P12B className={styles.pillText}>{meta.label}</P12B>
        </span>

        {typeof isActive === "boolean" && (
          <span
            className={`${styles.pill} ${
              isActive ? styles.activePill : styles.inactivePill
            }`}
          >
            <P12B className={styles.pillText}>
              {isActive ? "Active Run" : "Historical (Inactive)"}
            </P12B>
          </span>
        )}
      </div>

      {showDescription && meta.description && (
        <span className={styles.desc}>{meta.description}</span>
      )}
    </div>
  );
}

export default RunStatusBadge;
