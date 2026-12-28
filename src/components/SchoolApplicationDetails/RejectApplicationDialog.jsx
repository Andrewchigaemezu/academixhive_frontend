import { useEffect, useId, useState } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./RejectApplicationDialog.module.css";

function RejectApplicationDialog({
  isOpen = false,
  schoolName = "",
  isSubmitting = false,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");

  const titleId = useId();
  const descriptionId = useId();
  const textareaId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSubmitting && typeof onCancel === "function") {
        onCancel();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setValidationError("Rejection reason is required.");
      return;
    }
    if (trimmed.length > 5000) {
      setValidationError("Rejection reason cannot exceed 5000 characters.");
      return;
    }

    setValidationError("");
    await onConfirm(trimmed);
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
        aria-describedby={descriptionId}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <H4B id={titleId} className={styles.title}>
          Reject Application{schoolName ? ` — ${schoolName}` : ""}
        </H4B>

        <P14 id={descriptionId} className={styles.description}>
          Enter a clear rejection reason for the administrative record. Rejected
          applications do not create schools or user accounts, and applicants are not
          emailed automatically.
        </P14>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className={styles.field}>
            <label htmlFor={textareaId} className={styles.label}>
              <P12B className={styles.labelText}>
                Rejection Reason <span className={styles.required}>*</span>
              </P12B>
            </label>
            <textarea
              id={textareaId}
              rows={4}
              value={reason}
              disabled={isSubmitting}
              onChange={(event) => {
                setReason(event.target.value);
                if (validationError) {
                  setValidationError("");
                }
              }}
              placeholder="Document the reason this application is being rejected..."
              aria-invalid={Boolean(validationError)}
              className={`${styles.textarea} ${
                validationError ? styles.textareaError : ""
              }`}
            />
            {validationError && (
              <P12 role="alert" className={styles.errorText}>
                {validationError}
              </P12>
            )}
          </div>

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancel}
              className={styles.actionBtn}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Rejecting..."
              className={`${styles.actionBtn} ${styles.dangerBtn}`}
            >
              Confirm Rejection
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RejectApplicationDialog;
