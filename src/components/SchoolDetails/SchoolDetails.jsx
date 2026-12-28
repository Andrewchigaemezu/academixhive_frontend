import { useState } from "react";
import { Link } from "react-router-dom";
import P12B from "../../utilities/P12";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import SchoolDetailsHeader from "./SchoolDetailsHeader";
import SchoolInfoGrid from "./SchoolInfoGrid";
import styles from "./SchoolDetails.module.css";

function SchoolDetails({
  isSuperAdmin = false,
  school = null,
  ownerUser = null,
  registration = null,
  isSelectedWorkspace = false,
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isMutating = false,
  feedback = null,
  onToggleWorkspace,
  onConfirmStatusToggle,
  onRetry,
}) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  if (!isSuperAdmin) {
    return (
      <div className={styles.page}>
        <FormError
          variant="error"
          title="Platform administrator access required"
          message="Only authenticated SUPER_ADMIN accounts can inspect school management details."
        />
        <Link to="/dashboard" className={styles.fallbackLink}>
          <P12B className={styles.fallbackLinkText}>Return to Dashboard</P12B>
        </Link>
      </div>
    );
  }

  if (isLoading && !school) {
    return (
      <div className={styles.page} aria-label="Loading school details">
        <div className={styles.skeletonHeader} />
        <div className={styles.skeletonGrid}>
          <div className={styles.skeletonCard} />
          <div className={styles.skeletonCard} />
        </div>
      </div>
    );
  }

  if (errorMessage || !school) {
    return (
      <div className={styles.page}>
        <Link to="/dashboard/schools" className={styles.fallbackLink}>
          <P12B className={styles.fallbackLinkText}>← Back to School Directory</P12B>
        </Link>

        <FormError
          variant="error"
          title="Unable to load school details"
          message={errorMessage || "The requested school record could not be retrieved."}
        />

        {typeof onRetry === "function" && (
          <div>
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
          </div>
        )}
      </div>
    );
  }

  const isActiveSchool = school.is_active !== false;

  async function handleConfirm() {
    if (typeof onConfirmStatusToggle !== "function") {
      return;
    }
    await onConfirmStatusToggle();
    setIsConfirmOpen(false);
  }

  return (
    <div className={styles.page}>
      {feedback?.message && (
        <FormError
          variant={feedback.type === "success" ? "success" : "error"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      <SchoolDetailsHeader
        school={school}
        isSelectedWorkspace={isSelectedWorkspace}
        isMutating={isMutating}
        onToggleWorkspace={onToggleWorkspace}
        onRequestStatusToggle={() => setIsConfirmOpen(true)}
      />

      <SchoolInfoGrid
        school={school}
        ownerUser={ownerUser}
        registration={registration}
        isSelectedWorkspace={isSelectedWorkspace}
      />

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={
          isActiveSchool
            ? `Deactivate ${school.name}?`
            : `Reactivate ${school.name}?`
        }
        message={
          isActiveSchool
            ? "Deactivating this school prevents its staff from accessing the portal while keeping all student, staff, and academic records intact."
            : "Reactivating this school immediately restores portal access while keeping all existing records intact."
        }
        confirmLabel={isActiveSchool ? "Deactivate School" : "Activate School"}
        confirmVariant={isActiveSchool ? "danger" : "primary"}
        isSubmitting={isMutating}
        loadingText={isActiveSchool ? "Deactivating..." : "Activating..."}
        onConfirm={handleConfirm}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
}

export default SchoolDetails;
