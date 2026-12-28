import { useEffect, useId } from "react";
import { formatStudentFullName } from "../../api/studentsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./TransferConfirmationDialog.module.css";

function TransferConfirmationDialog({
  isOpen = false,
  mode = "review", // "review" | "score-warning"
  sourceSummary = "",
  destinationSummary = "",
  selectedStudents = [],
  backendWarningMessage = "",
  isSubmitting = false,
  onConfirmTransfer,
  onConfirmScoreDeletion,
  onCancel,
}) {
  const titleId = useId();
  const safeStudents = Array.isArray(selectedStudents) ? selectedStudents : [];
  const isScoreWarning = mode === "score-warning";

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    function handleKeyDown(event) {
      if (
        event.key === "Escape" &&
        !isSubmitting &&
        typeof onCancel === "function"
      ) {
        onCancel();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!isSubmitting && typeof onCancel === "function") {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <H4B id={titleId} className={styles.title}>
            {isScoreWarning
              ? "Confirm Existing Raw Score Deletion"
              : "Review Student Placement Transfer"}
          </H4B>
          <P14 className={styles.subtitle}>
            {isScoreWarning
              ? "The backend requires explicit confirmation before deleting existing current-term raw scores."
              : "Verify the source placement, destination placement, and selected students before submitting."}
          </P14>
        </div>

        {isScoreWarning && (
          <div className={styles.warningBanner} role="alert">
            <P14B className={styles.warningTitle}>
              Existing raw scores will be permanently deleted
            </P14B>
            <P12 className={styles.warningBody}>
              {backendWarningMessage ||
                "One or more selected students already have raw scores recorded in the source class for this academic term. Confirming this transfer will delete those current-term raw scores."}
            </P12>
          </div>
        )}

        <div className={styles.routeBox}>
          <div className={styles.routeSide}>
            <P12B className={styles.routeLabel}>Source Placement</P12B>
            <P14B className={styles.routeVal}>{sourceSummary}</P14B>
          </div>
          <div className={styles.routeSide}>
            <P12B className={styles.routeLabel}>Destination Placement</P12B>
            <P14B className={styles.routeVal}>{destinationSummary}</P14B>
          </div>
        </div>

        <div className={styles.studentPreview}>
          <P12B className={styles.previewLabel}>
            Selected Students ({safeStudents.length})
          </P12B>
          <ul className={styles.previewList}>
            {safeStudents.map((s) => (
              <li key={s.id} className={styles.previewItem}>
                <P14B className={styles.previewName}>
                  {formatStudentFullName(s)}
                </P14B>
                <P12 className={styles.previewReg}>
                  {s.registration_number}
                </P12>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className={styles.btn}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Processing Transfer..."
            onClick={isScoreWarning ? onConfirmScoreDeletion : onConfirmTransfer}
            className={`${styles.btn} ${isScoreWarning ? styles.dangerBtn : ""}`}
          >
            {isScoreWarning
              ? "Delete Raw Scores & Confirm Transfer"
              : "Confirm & Execute Transfer"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default TransferConfirmationDialog;
