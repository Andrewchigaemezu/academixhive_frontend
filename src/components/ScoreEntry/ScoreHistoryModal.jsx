import { useEffect, useId } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import ScoreHistoryPanel from "./ScoreHistoryPanel";
import styles from "./ScoreHistoryModal.module.css";

function ScoreHistoryModal({
  isOpen = false,
  target = null,
  historyData = null,
  isLoading = false,
  errorMessage = "",
  errorStatus = null,
  onRetry,
  onClose,
}) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && typeof onClose === "function") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !target) {
    return null;
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <H4B id={titleId} className={styles.title}>
              Score Audit History
            </H4B>
            <P12 className={styles.subtitle}>
              Chronological audit log of recorded changes for this student score.
            </P12>
          </div>

          <div className={styles.headerActions}>
            {target.scoreId && (
              <Link
                to={`/dashboard/scores/${target.scoreId}/history`}
                state={{
                  studentName: target.studentName,
                  registrationNumber: target.registrationNumber,
                  subjectName: target.subjectName,
                }}
                className={styles.standaloneLink}
              >
                <P12B className={styles.standaloneLinkText}>
                  Open Full View →
                </P12B>
              </Link>
            )}
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className={styles.closeBtn}
            >
              Close
            </Button>
          </div>
        </div>

        <div className={styles.body}>
          <ScoreHistoryPanel
            scoreId={target.scoreId}
            studentName={target.studentName}
            registrationNumber={target.registrationNumber}
            subjectName={target.subjectName}
            historyData={historyData}
            isLoading={isLoading}
            errorMessage={errorMessage}
            errorStatus={errorStatus}
            onRetry={onRetry}
          />
        </div>
      </div>
    </div>
  );
}

export default ScoreHistoryModal;
