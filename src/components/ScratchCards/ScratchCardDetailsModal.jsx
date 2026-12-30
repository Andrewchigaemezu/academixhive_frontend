import { useEffect, useId } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import {
  formatScratchCardDateTime,
  formatScratchCardSerial,
  SCRATCH_CARD_STATUSES,
} from "../../api/scratchCardsApi";
import tableStyles from "./ScratchCardsTable.module.css";
import styles from "./ScratchCardDetailsModal.module.css";

function ScratchCardDetailsModal({
  isOpen = false,
  card = null,
  isLoading = false,
  errorMessage = "",
  isMutating = false,
  reprintLoading = false,
  onClose,
  onRetry,
  onPrint,
  onRequestReplace,
  onRequestRevoke,
}) {
  const titleId = useId();
  const descriptionId = useId();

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

  if (!isOpen) {
    return null;
  }

  const isActive = card?.status === SCRATCH_CARD_STATUSES.ACTIVE;
  const usageCount = Number(card?.usage_count ?? 0);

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
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <P12B className={styles.eyebrow}>Scratch Card Inspection</P12B>
            <H4B id={titleId} className={styles.title}>
              {card?.id ? formatScratchCardSerial(card.id) : "Scratch Card Details"}
            </H4B>
            <P14 id={descriptionId} className={styles.subtitle}>
              Student scope, lifecycle status, usage history, and credential protection metadata.
            </P14>
          </div>

          {card?.status && (
            <span
              className={`${tableStyles.statusBadge} ${
                isActive ? tableStyles.statusActive : tableStyles.statusRevoked
              }`}
            >
              <P12B className={tableStyles.statusText}>{card.status}</P12B>
            </span>
          )}
        </div>

        <div className={styles.body}>
          {isLoading ? (
            <div className={styles.skeletonGroup} aria-label="Loading card details">
              <div className={styles.skeletonCard} />
              <div className={styles.skeletonCard} />
            </div>
          ) : errorMessage ? (
            <div className={styles.errorBox}>
              <FormError
                variant="error"
                title="Unable to retrieve scratch card details"
                message={errorMessage}
              />
              {typeof onRetry === "function" && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onRetry}
                  className={styles.compactBtn}
                >
                  Retry
                </Button>
              )}
            </div>
          ) : card ? (
            <>
              <FormError
                variant="info"
                title="Plaintext PIN protected in metadata views"
                message="Metadata inspection never exposes the 12-digit PIN. Use Print Card to retrieve the authorized credential sheet for ACTIVE cards."
              />

              <section className={styles.section} aria-label="Student and academic context">
                <P12B className={styles.sectionHeading}>
                  Student &amp; Academic Scope
                </P12B>
                <dl className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Student Name</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>
                        {card.student_name || `Student #${card.student_id}`}
                      </P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Registration Number</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValueMono}>
                        {card.registration_number || "—"}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>School</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {card.school_name || `School #${card.school_id}`}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Assigned Class</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {card.class_name || `Class #${card.school_class_id}`}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Academic Session</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {card.session_name || `Session #${card.academic_session_id}`}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Academic Term</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {card.term_name || `Term #${card.academic_term_id}`}
                      </P14>
                    </dd>
                  </div>
                </dl>
              </section>

              <section className={styles.section} aria-label="Usage and redemption statistics">
                <P12B className={styles.sectionHeading}>
                  Redemption &amp; Usage History
                </P12B>
                <dl className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Total Result Checks</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>
                        {usageCount} {usageCount === 1 ? "use" : "uses"}
                      </P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Redemption Policy</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        Reusable while ACTIVE in bound term
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>First Used At</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {formatScratchCardDateTime(card.first_used_at, "Not yet used")}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Last Used At</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {formatScratchCardDateTime(card.last_used_at, "Not yet used")}
                      </P14>
                    </dd>
                  </div>
                </dl>
              </section>

              <section className={styles.section} aria-label="Lifecycle audit">
                <P12B className={styles.sectionHeading}>Lifecycle &amp; Audit</P12B>
                <dl className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Database Card ID</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValueMono}>#{card.id}</P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Created By</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {card.created_by_name || `User #${card.created_by}`}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Created At</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {formatScratchCardDateTime(card.created_at)}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Revoked At</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {formatScratchCardDateTime(card.revoked_at, "Not revoked")}
                      </P14>
                    </dd>
                  </div>
                </dl>
              </section>
            </>
          ) : null}
        </div>

        <div className={styles.footer}>
          {card && isActive && (
            <div className={styles.footerLeftActions}>
              <Button
                type="button"
                variant="primary"
                isLoading={reprintLoading}
                loadingText="Preparing..."
                disabled={isMutating}
                onClick={() => onPrint?.(card)}
                className={styles.compactBtn}
              >
                Print Card
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isMutating}
                onClick={() => onRequestReplace?.(card)}
                className={styles.compactBtn}
              >
                Replace Card
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isMutating}
                onClick={() => onRequestRevoke?.(card)}
                className={`${styles.compactBtn} ${styles.dangerOutlineBtn}`}
              >
                Revoke Card
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className={styles.compactBtn}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ScratchCardDetailsModal;
