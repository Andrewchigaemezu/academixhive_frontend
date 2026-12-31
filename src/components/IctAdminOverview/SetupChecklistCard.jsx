import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import styles from "./SetupChecklistCard.module.css";

function getStatusDisplay(item) {
  if (!item?.available) {
    return {
      label: "Unavailable",
      badgeClass: styles.badgeUnavailable,
    };
  }
  if (item.ready) {
    return {
      label: "Ready",
      badgeClass: styles.badgeReady,
    };
  }
  return {
    label: "Pending",
    badgeClass: styles.badgePending,
  };
}

function SetupChecklistCard({ checklist = [], isLoading = false }) {
  const safeChecklist = Array.isArray(checklist) ? checklist : [];
  const readyCount = safeChecklist.filter((item) => item?.ready).length;

  return (
    <section
      className={styles.card}
      aria-labelledby="ict-setup-checklist-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="ict-setup-checklist-heading" className={styles.title}>
            School Setup Checklist
          </H4B>
          <P12 className={styles.subtitle}>
            Track active session, term, classes, subjects, result grading, and
            staffing prerequisites before term result processing.
          </P12>
        </div>
        <span className={styles.summaryPill}>
          <P12B className={styles.summaryPillText}>
            {readyCount}/{safeChecklist.length} Ready
          </P12B>
        </span>
      </div>

      {isLoading ? (
        <div
          className={styles.skeletonList}
          aria-label="Loading school setup checklist"
        >
          <div className={styles.skeletonItem} />
          <div className={styles.skeletonItem} />
          <div className={styles.skeletonItem} />
        </div>
      ) : safeChecklist.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>No setup items available</P14B>
          <P12 className={styles.emptySubtitle}>
            Verify your school permissions or reload the overview.
          </P12>
        </div>
      ) : (
        <div className={styles.list}>
          {safeChecklist.map((item, idx) => {
            const status = getStatusDisplay(item);
            return (
              <div key={item.key || idx} className={styles.row}>
                <div className={styles.stepNum} aria-hidden="true">
                  <P12B className={styles.stepNumText}>{idx + 1}</P12B>
                </div>

                <div className={styles.rowCopy}>
                  <div className={styles.rowTop}>
                    <P14B className={styles.rowTitle}>{item.label}</P14B>
                    <span className={`${styles.badge} ${status.badgeClass}`}>
                      <P12B className={styles.badgeText}>{status.label}</P12B>
                    </span>
                  </div>
                  <P12 className={styles.rowDetail}>{item.detail}</P12>
                </div>

                {item.to && (
                  <Link to={item.to} className={styles.actionLink}>
                    <P12B className={styles.actionLinkText}>
                      {item.ready ? "Review →" : "Configure →"}
                    </P12B>
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SetupChecklistCard;
