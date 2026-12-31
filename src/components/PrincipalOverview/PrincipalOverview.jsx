import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import AcademicReadinessCard from "./AcademicReadinessCard";
import PrincipalQuickActions from "./PrincipalQuickActions";
import PrincipalStatsGrid from "./PrincipalStatsGrid";
import styles from "./PrincipalOverview.module.css";

function PrincipalOverview({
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
  const displayName = user?.full_name || user?.fullName || "Principal";
  const isSchoolActive = school?.is_active !== false;
  const activeSession = data.activeSession || null;
  const activeTerm = data.activeTerm || null;
  const warnings = Array.isArray(data.warnings) ? data.warnings : [];

  return (
    <div className={styles.page}>
      <section
        className={styles.welcomeCard}
        aria-labelledby="principal-welcome-heading"
      >
        <div className={styles.accentBar} aria-hidden="true" />
        <div className={styles.contentRow}>
          <div className={styles.copyBlock}>
            <div className={styles.badgeRow}>
              <span className={styles.roleBadge}>
                <P12B className={styles.roleBadgeText}>PRINCIPAL</P12B>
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

            <H2B id="principal-welcome-heading" className={styles.heading}>
              Welcome back, {displayName}
            </H2B>

            <P14 className={styles.subtitle}>
              Monitor school-wide enrollment, teaching &amp; ICT staff activity,
              academic session progress, and result readiness for{" "}
              <strong>{schoolName}</strong>.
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
            title="Unable to load school overview"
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
          title="Some optional school metrics could not be loaded"
          message={warnings[0]}
        />
      )}

      <PrincipalStatsGrid
        studentSummary={data.studentSummary || null}
        staffSummary={data.staffSummary || null}
        classes={data.classes || []}
        classesAvailable={Boolean(data.classesAvailable)}
        subjects={data.subjects || []}
        subjectsAvailable={Boolean(data.subjectsAvailable)}
        runsSummary={data.runsSummary || null}
        runsAvailable={Boolean(data.runsAvailable)}
        activeSession={activeSession}
        activeTerm={activeTerm}
        isLoading={isLoading}
      />

      <div className={styles.contentGrid}>
        <AcademicReadinessCard
          activeSession={activeSession}
          activeTerm={activeTerm}
          resultConfig={data.resultConfig || null}
          resultConfigAvailable={Boolean(data.resultConfigAvailable)}
          activeSuspensions={data.activeSuspensions || null}
          suspensionsAvailable={Boolean(data.suspensionsAvailable)}
          runsSummary={data.runsSummary || null}
          runsAvailable={Boolean(data.runsAvailable)}
          permissions={permissions}
          isLoading={isLoading}
        />

        <PrincipalQuickActions
          permissions={permissions}
          onRefresh={onRetry}
          isRefreshing={isRefreshing}
        />
      </div>
    </div>
  );
}

export default PrincipalOverview;
