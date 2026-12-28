import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14B from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./QuickActionsCard.module.css";

function QuickActionsCard({
  user = null,
  onRefresh = null,
  isRefreshing = false,
}) {
  return (
    <aside className={styles.stack} aria-label="Quick actions and account scope">
      <section className={styles.card} aria-labelledby="quick-actions-heading">
        <div className={styles.header}>
          <H4B id="quick-actions-heading" className={styles.title}>
            Quick Actions
          </H4B>
          <P12 className={styles.subtitle}>
            Implemented platform routes and session utilities.
          </P12>
        </div>

        <div className={styles.actionList}>
          <Button
            type="button"
            variant="primary"
            fullWidth
            isLoading={isRefreshing}
            loadingText="Refreshing data..."
            onClick={() => typeof onRefresh === "function" && onRefresh()}
            className={styles.refreshBtn}
          >
            Refresh Platform Overview
          </Button>

          <Link to="/dashboard/schools" className={styles.actionLink}>
            <div className={styles.actionCopy}>
              <P14B className={styles.actionLabel}>School Directory</P14B>
              <P12 className={styles.actionHint}>
                Search, inspect, and manage active school status
              </P12>
            </div>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
          </Link>

          <Link to="/dashboard/applications" className={styles.actionLink}>
            <div className={styles.actionCopy}>
              <P14B className={styles.actionLabel}>School Applications</P14B>
              <P12 className={styles.actionHint}>
                Review pending registrations and provision schools
              </P12>
            </div>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
          </Link>

          <Link to="/change-password" className={styles.actionLink}>
            <div className={styles.actionCopy}>
              <P14B className={styles.actionLabel}>Change Account Password</P14B>
              <P12 className={styles.actionHint}>
                Update your current platform administrator credentials
              </P12>
            </div>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
          </Link>

          <Link to="/" className={styles.actionLink}>
            <div className={styles.actionCopy}>
              <P14B className={styles.actionLabel}>Public Website</P14B>
              <P12 className={styles.actionHint}>
                Open the public-facing AcademixHive portal page
              </P12>
            </div>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="platform-scope-heading">
        <H4B id="platform-scope-heading" className={styles.title}>
          Administrator Scope
        </H4B>
        <dl className={styles.scopeList}>
          <div className={styles.scopeRow}>
            <dt>
              <P12 className={styles.scopeKey}>Signed-in Email</P12>
            </dt>
            <dd>
              <P12B className={styles.scopeVal}>{user?.email || "Not available"}</P12B>
            </dd>
          </div>
          <div className={styles.scopeRow}>
            <dt>
              <P12 className={styles.scopeKey}>Authorization Scope</P12>
            </dt>
            <dd>
              <P12B className={styles.scopeVal}>
                {user?.school_id == null ? "Platform-wide (school_id = null)" : `School #${user.school_id}`}
              </P12B>
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}

export default QuickActionsCard;
