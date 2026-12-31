import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import IctAdminStatsGrid from "./IctAdminStatsGrid";
import IctQuickActionsCard from "./IctQuickActionsCard";
import SetupChecklistCard from "./SetupChecklistCard";
import styles from "./IctAdminOverview.module.css";

function IctAdminOverview({
  user = null,
  permissions = [],
  dashboardData = null,
  isLoading = false,
  isRefreshing = false,
  onRetry = null,
}) {
  const data = dashboardData || {};
  const school = data.school || user?.school || null;
  const schoolName =
    school?.name ||
    (user?.school_id ? `School #${user.school_id}` : "Assigned School");
  const displayName = user?.full_name || user?.fullName || "ICT Administrator";
  const isSchoolActive = school?.is_active !== false;
  const activeSession = data.activeSession || null;
  const activeTerm = data.activeTerm || null;
  const checklist = Array.isArray(data.checklist) ? data.checklist : [];
  const warnings = Array.isArray(data.warnings) ? data.warnings : [];

  return (
    <div className={styles.page}>
      <section
        className={styles.welcomeCard}
        aria-labelledby="ict-admin-welcome-heading"
      >
        <div className={styles.accentBar} aria-hidden="true" />
        <div className={styles.contentRow}>
          <div className={styles.copyBlock}>
            <div className={styles.badgeRow}>
              <span className={styles.roleBadge}>
                <P12B className={styles.roleBadgeText}>ICT ADMIN</P12B>
              </span>
              <span
                className={`${styles.statusBadge} ${
                  isSchoolActive ? styles.statusActive : styles.statusInactive
                }`}
              >
                <P12B className={styles.statusText}>
                  {isSchoolActive ? "School Active" : "School Inactive"}
                </P12B>
              </span>
              {activeSession?.name && (
                <span className={styles.contextBadge}>
                  <P12 className={styles.contextBadgeText}>
                    Session: {activeSession.name}
                  </P12>
                </span>
              )}
              {activeTerm?.name && (
                <span className={styles.contextBadge}>
                  <P12 className={styles.contextBadgeText}>
                    Term: {activeTerm.name}
                  </P12>
                </span>
              )}
            </div>

            <H2B id="ict-admin-welcome-heading" className={styles.heading}>
              Welcome back, {displayName}
            </H2B>

            <P14 className={styles.subtitle}>
              Coordinate academic structure setup, student enrollment records,
              Teacher account onboarding, and class/subject teaching assignments
              for <strong>{schoolName}</strong>.
            </P14>
          </div>

          <div className={styles.metaColumn}>
            <div className={styles.metaBox}>
              <P12 className={styles.metaLabel}>School</P12>
              <P12B className={styles.metaValue}>{schoolName}</P12B>
            </div>
            <div className={styles.metaBox}>
              <P12 className={styles.metaLabel}>Current Academic Period</P12>
              <P12B className={styles.metaValue}>
                {activeSession?.name
                  ? `${activeSession.name}${activeTerm?.name ? ` • ${activeTerm.name}` : ""}`
                  : "Not configured"}
              </P12B>
            </div>
            {data.generatedDateLabel && (
              <div className={styles.metaBox}>
                <P12 className={styles.metaLabel}>Today</P12>
                <P12B className={styles.metaValue}>
                  {data.generatedDateLabel}
                </P12B>
              </div>
            )}
          </div>
        </div>
      </section>

      {data.errorMessage && (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load ICT administration overview"
            message={data.errorMessage}
          />
          {typeof onRetry === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              isLoading={isRefreshing}
              loadingText="Retrying..."
              className={styles.retryButton}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {!data.errorMessage && warnings.length > 0 && (
        <FormError
          variant="warning"
          title="Some setup metrics could not be loaded"
          message={warnings[0]}
        />
      )}

      <IctAdminStatsGrid
        studentSummary={data.studentSummary || null}
        staffSummary={data.staffSummary || null}
        classes={data.classes || []}
        classesAvailable={Boolean(data.classesAvailable)}
        subjects={data.subjects || []}
        subjectsAvailable={Boolean(data.subjectsAvailable)}
        checklist={checklist}
        activeSession={activeSession}
        isLoading={isLoading}
      />

      <div className={styles.contentGrid}>
        <SetupChecklistCard checklist={checklist} isLoading={isLoading} />

        <IctQuickActionsCard
          permissions={permissions}
          onRefresh={onRetry}
          isRefreshing={isRefreshing}
        />
      </div>
    </div>
  );
}

export default IctAdminOverview;
