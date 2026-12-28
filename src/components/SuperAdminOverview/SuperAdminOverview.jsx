import WelcomeSection from "./WelcomeSection";
import PlatformStatsGrid from "./PlatformStatsGrid";
import RecentSchoolsCard from "./RecentSchoolsCard";
import QuickActionsCard from "./QuickActionsCard";
import FormError from "../shared/FormError";
import Button from "../shared/Button";
import styles from "./SuperAdminOverview.module.css";

function formatCurrentDate() {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  } catch {
    return new Date().toDateString();
  }
}

function SuperAdminOverview({
  user = null,
  activeSchool = null,
  isSuperAdmin = false,
  schools = [],
  schoolsAvailable = true,
  pendingApplicationsTotal = null,
  isPendingAvailable = true,
  errorMessage = "",
  partialWarning = "",
  isLoading = false,
  isRefreshing = false,
  onSelectSchool = null,
  onRetry = null,
}) {
  const formattedDate = formatCurrentDate();
  const safeSchools = Array.isArray(schools) ? schools : [];
  const totalSchools = safeSchools.length;
  const activeSchools = safeSchools.filter((s) => s?.is_active === true).length;
  const inactiveSchools = safeSchools.filter((s) => s?.is_active === false).length;

  if (!isSuperAdmin) {
    return (
      <div className={styles.page}>
        <WelcomeSection
          user={user}
          activeSchool={activeSchool}
          formattedDate={formattedDate}
        />
        <FormError
          variant="warning"
          title="Role-specific overview pending"
          message="Your account is signed in, and dedicated overview widgets for your role will appear here once configured."
        />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <WelcomeSection
        user={user}
        activeSchool={activeSchool}
        formattedDate={formattedDate}
      />

      {errorMessage && (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load platform overview"
            message={errorMessage}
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

      {!errorMessage && partialWarning && (
        <FormError
          variant="warning"
          title="Partial platform metrics"
          message={partialWarning}
        />
      )}

      <PlatformStatsGrid
        totalSchools={totalSchools}
        activeSchools={activeSchools}
        inactiveSchools={inactiveSchools}
        pendingApplicationsTotal={pendingApplicationsTotal}
        schoolsAvailable={schoolsAvailable}
        isPendingAvailable={isPendingAvailable}
        isLoading={isLoading}
      />

      <div className={styles.contentGrid}>
        <RecentSchoolsCard
          schools={safeSchools}
          schoolsAvailable={schoolsAvailable}
          activeSchool={activeSchool}
          onSelectSchool={onSelectSchool}
          isLoading={isLoading}
        />

        <QuickActionsCard
          user={user}
          onRefresh={onRetry}
          isRefreshing={isRefreshing}
        />
      </div>
    </div>
  );
}

export default SuperAdminOverview;
