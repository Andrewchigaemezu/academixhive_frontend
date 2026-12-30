import { useEffect, useId, useRef, useState } from "react";
import { normalizeApiError } from "../../api/apiClient";
import {
  MAX_REVOCATION_REASON_LENGTH,
  revokeSchoolAccessCode,
} from "../../api/schoolAccessCodeApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./RevokeAccessCodeModal.module.css";

function RevokeAccessCodeModal({
  code = null,
  isOpen = false,
  onCancel,
  onRevoked,
}) {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const abortRef = useRef(null);

  const titleId = useId();
  const descriptionId = useId();
  const textareaId = useId();

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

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

  if (!isOpen || !code) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmed = reason.trim();
    if (trimmed.length > MAX_REVOCATION_REASON_LENGTH) {
      setValidationError(
        `Revocation reason cannot exceed ${MAX_REVOCATION_REASON_LENGTH} characters.`
      );
      return;
    }

    setValidationError("");
    setSubmitError("");
    setIsSubmitting(true);

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await revokeSchoolAccessCode(
        code.id,
        { reason: trimmed || null },
        { signal: controller.signal }
      );
      if (typeof onRevoked === "function") {
        onRevoked(result);
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setSubmitError(
          normalized.message ||
            "Unable to revoke this access code right now. Please try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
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
          Revoke Access Code
        </H4B>

        <div className={styles.targetBox}>
          <div className={styles.targetRow}>
            <P12 className={styles.targetLabel}>Access Code</P12>
            <P14B className={styles.targetValue}>
              {code.code || "Legacy Code (Hash-Only)"}
            </P14B>
          </div>
          <div className={styles.targetRow}>
            <P12 className={styles.targetLabel}>Current Status</P12>
            <P12B className={styles.statusValue}>{code.status}</P12B>
          </div>
        </div>

        <P14 id={descriptionId} className={styles.description}>
          Revoking this code immediately blocks any future school registrations using it.
          Any schools already registered with this code remain completely unaffected. This
          action cannot be undone or reactivated.
        </P14>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <FormError
            variant="error"
            title="Revocation failed"
            message={submitError}
          />

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor={textareaId} className={styles.label}>
                <P12B className={styles.labelText}>
                  Revocation Reason (Optional)
                </P12B>
              </label>
              <P12 className={styles.counter}>
                {reason.trim().length}/{MAX_REVOCATION_REASON_LENGTH}
              </P12>
            </div>
            <textarea
              id={textareaId}
              rows={3}
              value={reason}
              disabled={isSubmitting}
              onChange={(event) => {
                setReason(event.target.value);
                if (validationError) {
                  setValidationError("");
                }
              }}
              placeholder="Optional administrative note explaining why this code is being revoked..."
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
              loadingText="Revoking Code..."
              className={`${styles.actionBtn} ${styles.dangerBtn}`}
            >
              Confirm Revocation
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RevokeAccessCodeModal;
