import { useEffect, useId, useState } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import {
  formatPinForPrint,
  formatScratchCardDateTime,
  formatScratchCardSerial,
} from "../../api/scratchCardsApi";
import styles from "./ScratchCardPrintModal.module.css";

function resolveStudentFullName(card) {
  if (typeof card?.student_name === "string" && card.student_name.trim()) {
    return card.student_name.trim();
  }
  return [card?.student_surname, card?.student_first_name]
    .filter((p) => typeof p === "string" && p.trim())
    .map((p) => p.trim())
    .join(" ");
}

function ScratchCardPrintModal({
  printSheet = null,
  onClose,
}) {
  const [revealPinsOnScreen, setRevealPinsOnScreen] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!printSheet) {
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
  }, [printSheet, onClose]);

  if (!printSheet) {
    return null;
  }

  const items = Array.isArray(printSheet.items) ? printSheet.items : [];

  function handlePrint() {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.toolbar}>
          <div className={styles.toolbarCopy}>
            <P12B className={styles.eyebrow}>AcademixHive Print Sheet</P12B>
            <H4B id={titleId} className={styles.title}>
              {printSheet.title || "Authorized Scratch Card Print Sheet"}
            </H4B>
            <P14 id={descriptionId} className={styles.subtitle}>
              {printSheet.subtitle
                ? `${printSheet.subtitle} • `
                : ""}
              {items.length} active printable card{items.length === 1 ? "" : "s"}.
            </P14>
          </div>

          <div className={styles.toolbarActions}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRevealPinsOnScreen((prev) => !prev)}
              className={styles.actionBtn}
            >
              {revealPinsOnScreen ? "Mask PINs on Screen" : "Reveal PINs on Screen"}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={items.length === 0}
              onClick={handlePrint}
              className={styles.actionBtn}
            >
              Print Scratch Cards
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className={styles.actionBtn}
            >
              Close
            </Button>
          </div>
        </div>

        <div className={styles.body}>
          <div className={styles.securityBanner}>
            <FormError
              variant="warning"
              title="Credential handling notice"
              message="PINs are masked on screen by default to prevent shoulder-surfing and are automatically printed cleanly when you click Print Scratch Cards. Closing this dialog clears plaintext PINs from active view state."
            />
          </div>

          {items.length === 0 ? (
            <div className={styles.emptyState}>
              <P14B className={styles.emptyTitle}>
                No printable ACTIVE scratch cards in this batch
              </P14B>
              <P14 className={styles.emptyBody}>
                Only ACTIVE cards with stored credentials can be printed. Revoked
                cards are excluded automatically.
              </P14>
            </div>
          ) : (
            <div className={styles.printGrid}>
              {items.map((entry, idx) => {
                const card = entry?.card || {};
                const cardId = card.card_id ?? card.id;
                const formattedPin = formatPinForPrint(entry?.pin || "");
                const studentName = resolveStudentFullName(card);
                const regNumber = card.registration_number || "—";

                return (
                  <article
                    key={`${cardId || idx}`}
                    className={styles.printCard}
                    aria-label={`Printable scratch card ${formatScratchCardSerial(cardId)}`}
                  >
                    <header className={styles.cardHeader}>
                      <div className={styles.brandBlock}>
                        <P12B className={styles.brandName}>AcademixHive</P12B>
                        <P12 className={styles.schoolName}>
                          {card.school_name || `School #${card.school_id}`}
                        </P12>
                      </div>
                      <span className={styles.serialTag}>
                        <P12B className={styles.serialText}>
                          {formatScratchCardSerial(cardId)}
                        </P12B>
                      </span>
                    </header>

                    <div className={styles.cardBody}>
                      <div className={styles.studentRow}>
                        <div>
                          <P12 className={styles.fieldLabel}>Student</P12>
                          <P14B className={styles.fieldValue}>
                            {studentName || `Student #${card.student_id}`}
                          </P14B>
                        </div>
                        <div className={styles.alignRight}>
                          <P12 className={styles.fieldLabel}>Reg. Number</P12>
                          <P12B className={styles.fieldValueMono}>
                            {regNumber}
                          </P12B>
                        </div>
                      </div>

                      <div className={styles.scopeRow}>
                        <div>
                          <P12 className={styles.fieldLabel}>Class</P12>
                          <P12B className={styles.fieldValueSmall}>
                            {card.class_name || `Class #${card.school_class_id}`}
                          </P12B>
                        </div>
                        <div>
                          <P12 className={styles.fieldLabel}>Session</P12>
                          <P12B className={styles.fieldValueSmall}>
                            {card.session_name || `Session #${card.academic_session_id}`}
                          </P12B>
                        </div>
                        <div>
                          <P12 className={styles.fieldLabel}>Term</P12>
                          <P12B className={styles.fieldValueSmall}>
                            {card.term_name || `Term #${card.academic_term_id}`}
                          </P12B>
                        </div>
                      </div>

                      <div className={styles.pinPanel}>
                        <P12B className={styles.pinLabel}>Result Access PIN</P12B>
                        <p className={styles.pinValue}>
                          <span
                            className={
                              revealPinsOnScreen
                                ? styles.pinVisibleScreen
                                : styles.pinMaskedScreen
                            }
                          >
                            {revealPinsOnScreen
                              ? formattedPin || "Unavailable"
                              : "••••-••••-••••"}
                          </span>
                          <span className={styles.pinPrintOnly}>
                            {formattedPin || "Unavailable"}
                          </span>
                        </p>
                      </div>
                    </div>

                    <footer className={styles.cardFooter}>
                      <P12 className={styles.instructions}>
                        Valid only for {card.school_name || "the issuing school"},{" "}
                        {card.session_name || "this session"} ({card.term_name || "term"}).
                      </P12>
                      <P12 className={styles.issuedDate}>
                        Issued: {formatScratchCardDateTime(card.created_at)}
                      </P12>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ScratchCardPrintModal;
