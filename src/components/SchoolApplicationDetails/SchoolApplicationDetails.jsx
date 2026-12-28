import { useState } from "react";
import { Link } from "react-router-dom";
import P12B from "../../utilities/P12";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import ApplicationDetailsHeader from "./ApplicationDetailsHeader";
import ApplicationInfoGrid from "./ApplicationInfoGrid";
import ApplicationTimelineCard from "./ApplicationTimelineCard";
import RejectApplicationDialog from "./RejectApplicationDialog";
import styles from "./SchoolApplicationDetails.module.css";

function SchoolApplicationDetails({
  isSuperAdmin = false,
  application = null,
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isMutating = false,
  feedback = null,
  onApprove,
  onReject,
  onResendCredentials,
  onRetry,
}) {
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isResendDialogOpen, setIsResendDialogOpen] = useState(false);

  if (!isSuperAdmin) {
    return (
      <div className={styles.page}>
        <FormError
          variant="error"
          title="Platform administrator access required"
          message="Only authenticated SUPER_ADMIN accounts can inspect and review school registration applications."
        />
        <Link to="/dashboard" className={styles.fallbackLink}>
          <P12B className={styles.fallbackLinkText}>Return to Dashboard</P12B>
        </Link>
      </div>
    );
  }

  if (isLoading && !application) {
    return (
      <div className={styles.page} aria-label="Loading application details">
        <div className={styles.skeletonHeader} />
        <div className={styles.skeletonGrid}>
          <div className={styles.skeletonCard} />
          <div className={styles.skeletonCard} />
        </div>
      </div>
    );
  }

  if (errorMessage || !application) {
    return (
      <div className={styles.page}>
        <Link to="/dashboard/applications" className={styles.fallbackLink}>
          <P12B className={styles.fallbackLinkText}>← Back to Applications</P12B>
        </Link>

        <FormError
          variant="error"
          title="Unable to load application details"
          message={
            errorMessage ||
            "The requested school application record could not be retrieved."
          }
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

  async function handleConfirmApprove() {
    if (typeof onApprove === "function") {
      await onApprove();
    }
    setIsApproveDialogOpen(false);
  }

  async function handleConfirmReject(reason) {
    if (typeof onReject === "function") {
      await onReject(reason);
    }
    setIsRejectDialogOpen(false);
  }

  async function handleConfirmResend() {
    if (typeof onResendCredentials === "function") {
      await onResendCredentials();
    }
    setIsResendDialogOpen(false);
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

      <ApplicationDetailsHeader
        application={application}
        isMutating={isMutating}
        onRequestApprove={() => setIsApproveDialogOpen(true)}
        onRequestReject={() => setIsRejectDialogOpen(true)}
        onRequestResend={() => setIsResendDialogOpen(true)}
      />

      <ApplicationInfoGrid application={application} />

      <ApplicationTimelineCard application={application} />

      <ConfirmDialog
        isOpen={isApproveDialogOpen}
        title={`Approve ${application.school_name}?`}
        message="Approving this application atomically provisions the new school, creates the Principal account with a temporary password, and sends onboarding credentials by email."
        confirmLabel="Approve & Provision School"
        confirmVariant="primary"
        isSubmitting={isMutating}
        loadingText="Approving & provisioning..."
        onConfirm={handleConfirmApprove}
        onCancel={() => setIsApproveDialogOpen(false)}
      />

      <RejectApplicationDialog
        isOpen={isRejectDialogOpen}
        schoolName={application.school_name}
        isSubmitting={isMutating}
        onConfirm={handleConfirmReject}
        onCancel={() => setIsRejectDialogOpen(false)}
      />

      <ConfirmDialog
        isOpen={isResendDialogOpen}
        title={`Resend credentials for ${application.school_name}?`}
        message="This generates a new temporary password for the provisioned Principal (only if they have not yet changed their initial password) and emails it to the applicant address."
        confirmLabel="Resend Credentials"
        confirmVariant="primary"
        isSubmitting={isMutating}
        loadingText="Resending..."
        onConfirm={handleConfirmResend}
        onCancel={() => setIsResendDialogOpen(false)}
      />
    </div>
  );
}

export default SchoolApplicationDetails;
