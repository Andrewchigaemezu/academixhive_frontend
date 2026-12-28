import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import styles from "./WelcomeSection.module.css";

function WelcomeSection({ user = null, activeSchool = null, formattedDate = "" }) {
  const displayName = user?.full_name || user?.fullName || "Administrator";
  const displayRole =
    user?.activeRole ||
    (Array.isArray(user?.roles) && user.roles[0]) ||
    user?.role ||
    "SUPER_ADMIN";

  return (
    <section className={styles.welcomeCard} aria-labelledby="super-admin-welcome-heading">
      <div className={styles.accentBar} aria-hidden="true" />
      <div className={styles.contentRow}>
        <div className={styles.copyBlock}>
          <div className={styles.badgeRow}>
            <span className={styles.roleBadge}>
              <P12B className={styles.roleBadgeText}>{displayRole}</P12B>
            </span>
            <span className={styles.scopeBadge}>
              <P12 className={styles.scopeBadgeText}>
                {user?.school_id == null
                  ? "Platform-Level Access"
                  : `School #${user.school_id}`}
              </P12>
            </span>
          </div>

          <H2B id="super-admin-welcome-heading" className={styles.heading}>
            Welcome back, {displayName}
          </H2B>

          <P14 className={styles.subtitle}>
            Monitor registered schools, active status distribution, and pending school
            applications across AcademixHive from one unified overview.
          </P14>
        </div>

        <div className={styles.metaColumn}>
          <div className={styles.metaBox}>
            <P12 className={styles.metaLabel}>Today</P12>
            <P12B className={styles.metaValue}>{formattedDate}</P12B>
          </div>
          <div className={styles.metaBox}>
            <P12 className={styles.metaLabel}>Workspace Context</P12>
            <P12B className={styles.metaValue}>
              {activeSchool?.name ? activeSchool.name : "All Platform Schools"}
            </P12B>
          </div>
        </div>
      </div>
    </section>
  );
}

export default WelcomeSection;
