import { useEffect, useId } from "react";
import { H4B } from "../../utilities/H4";
import P14 from "../../utilities/P14";
import Button from "./Button";
import styles from "./ConfirmDialog.module.css";

function ConfirmDialog({
  isOpen = false,
  title = "Confirm action",
  message = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  isSubmitting = false,
  loadingText = "Processing...",
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descriptionId = useId();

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
        <div className={styles.header}>
          <H4B id={titleId} className={styles.title}>
            {title}
          </H4B>
        </div>

        <P14 id={descriptionId} className={styles.message}>
          {message}
        </P14>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className={styles.actionButton}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={confirmVariant === "danger" ? "primary" : confirmVariant}
            isLoading={isSubmitting}
            loadingText={loadingText}
            onClick={onConfirm}
            className={`${styles.actionButton} ${
              confirmVariant === "danger" ? styles.dangerButton : ""
            }`}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
