import { useEffect, useId } from "react";
import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import styles from "./AcademicEntityModal.module.css";

function AcademicEntityModal({
  isOpen = false,
  title = "",
  subtitle = "",
  isSubmitting = false,
  onClose,
  children,
}) {
  const titleId = useId();
  const subtitleId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSubmitting && typeof onClose === "function") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!isSubmitting && typeof onClose === "function") {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <H4B id={titleId} className={styles.title}>
              {title}
            </H4B>
            {subtitle && (
              <P12 id={subtitleId} className={styles.subtitle}>
                {subtitle}
              </P12>
            )}
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close dialog"
            className={styles.closeBtn}
          >
            ✕
          </button>
        </div>

        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}

export default AcademicEntityModal;
