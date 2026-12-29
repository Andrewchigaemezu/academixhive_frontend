import { useEffect, useId, useRef, useState } from "react";
import { normalizeApiError } from "../../api/apiClient";
import {
  formatAccessCodeDateTime,
  generateSchoolAccessCode,
} from "../../api/schoolAccessCodeApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./GenerateAccessCodeModal.module.css";

function parseStrictPositiveInt(rawValue) {
  const trimmed = typeof rawValue === "string" ? rawValue.trim() : String(rawValue ?? "").trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

function GenerateAccessCodeModal({
  isOpen = false,
  onClose,
  onGenerated,
}) {
  const [maxUsesInput, setMaxUsesInput] = useState("1");
  const [enableExpiration, setEnableExpiration] = useState(false);
  const [expiresInDaysInput, setExpiresInDaysInput] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Short-lived in-memory state holding the one-time plaintext response.
  // Cleared automatically on modal close and component unmount.
  const [generatedResult, setGeneratedResult] = useState(null);
  const [copyStatus, setCopyStatus] = useState("idle"); // idle | copied | unavailable
  const codeInputRef = useRef(null);
  const abortRef = useRef(null);

  const titleId = useId();
  const descriptionId = useId();
  const checkboxId = useId();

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
      if (event.key === "Escape" && !isSubmitting && typeof onClose === "function") {
        setGeneratedResult(null);
        setCopyStatus("idle");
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

  function handleRequestClose() {
    if (isSubmitting) {
      return;
    }
    setGeneratedResult(null);
    setCopyStatus("idle");
    if (typeof onClose === "function") {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const nextErrors = {};
    const parsedMaxUses = parseStrictPositiveInt(maxUsesInput);
    if (!parsedMaxUses) {
      nextErrors.max_uses = "Maximum uses must be a positive whole number (1 or higher).";
    }

    let parsedExpiresInDays = null;
    if (enableExpiration) {
      parsedExpiresInDays = parseStrictPositiveInt(expiresInDaysInput);
      if (!parsedExpiresInDays) {
        nextErrors.expires_in_days =
          "Expiration period must be a positive whole number of days (1 or higher).";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitError("");
    setIsSubmitting(true);

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await generateSchoolAccessCode(
        {
          maxUses: parsedMaxUses,
          expiresInDays: parsedExpiresInDays,
        },
        { signal: controller.signal }
      );

      setGeneratedResult(result);
      setCopyStatus("idle");
      if (typeof onGenerated === "function") {
        onGenerated(result);
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setSubmitError(
          normalized.message ||
            "Unable to generate a school access code right now. Please try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyCode() {
    const plaintext = generatedResult?.code;
    if (!plaintext) {
      return;
    }

    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== "function"
      ) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(plaintext);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("unavailable");
      if (codeInputRef.current) {
        codeInputRef.current.focus();
        codeInputRef.current.select();
      }
    }
  }

  function handleSelectPlaintext() {
    if (codeInputRef.current) {
      codeInputRef.current.select();
    }
  }

  return (
    <div
      className={styles.backdrop}
      onClick={generatedResult ? undefined : handleRequestClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        {generatedResult ? (
          <>
            <div className={styles.header}>
              <div className={styles.headerCopy}>
                <span className={styles.oneTimePill}>
                  <P12B className={styles.oneTimePillText}>
                    One-Time Plaintext Reveal
                  </P12B>
                </span>
                <H4B id={titleId} className={styles.title}>
                  Access Code Generated
                </H4B>
              </div>
            </div>

            <FormError
              variant="warning"
              title="Copy and save this code now"
              message={
                generatedResult.security_notice ||
                "This plaintext access code is shown only once. AcademixHive stores only a cryptographic hash and cannot retrieve or display this code again after you close this dialog."
              }
            />

            <P14 id={descriptionId} className={styles.description}>
              Share this code securely with authorized school founders or administrators so
              they can complete school registration under your platform ownership.
            </P14>

            <div className={styles.secretBox}>
              <label htmlFor="generated-plaintext-code" className={styles.secretLabel}>
                <P12B className={styles.secretLabelText}>Generated Access Code</P12B>
              </label>

              <div className={styles.secretRow}>
                <input
                  ref={codeInputRef}
                  id="generated-plaintext-code"
                  type="text"
                  readOnly
                  value={generatedResult.code || ""}
                  onClick={handleSelectPlaintext}
                  onFocus={handleSelectPlaintext}
                  className={styles.secretInput}
                  aria-label="Generated plaintext access code"
                />
                <Button
                  type="button"
                  variant={copyStatus === "copied" ? "secondary" : "primary"}
                  onClick={handleCopyCode}
                  className={styles.copyButton}
                >
                  {copyStatus === "copied" ? "Copied" : "Copy Code"}
                </Button>
              </div>

              {copyStatus === "copied" && (
                <FormError
                  variant="success"
                  message="Access code copied to clipboard. Store or transmit it securely before closing."
                />
              )}

              {copyStatus === "unavailable" && (
                <FormError
                  variant="warning"
                  message="Automatic clipboard access is unavailable in this browser context. Select the full code above and copy it manually (Ctrl+C / Cmd+C)."
                />
              )}
            </div>

            <dl className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <dt>
                  <P12 className={styles.metaLabel}>Code Prefix (Tracked)</P12>
                </dt>
                <dd>
                  <code className={styles.metaCode}>
                    {generatedResult.code_prefix}
                  </code>
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt>
                  <P12 className={styles.metaLabel}>Maximum Uses</P12>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>
                    {generatedResult.max_uses}
                  </P14B>
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt>
                  <P12 className={styles.metaLabel}>Expiration</P12>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>
                    {generatedResult.expires_at
                      ? formatAccessCodeDateTime(generatedResult.expires_at)
                      : "No expiration"}
                  </P14B>
                </dd>
              </div>
              <div className={styles.metaItem}>
                <dt>
                  <P12 className={styles.metaLabel}>Status</P12>
                </dt>
                <dd>
                  <P14B className={styles.metaValue}>
                    {generatedResult.status}
                  </P14B>
                </dd>
              </div>
            </dl>

            <div className={styles.actions}>
              <Button
                type="button"
                variant="primary"
                onClick={handleRequestClose}
                className={styles.primaryActionBtn}
              >
                I Have Saved This Code — Close
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className={styles.header}>
              <div className={styles.headerCopy}>
                <H4B id={titleId} className={styles.title}>
                  Generate School Access Code
                </H4B>
                <P14 id={descriptionId} className={styles.description}>
                  Configure redemption limits and optional expiration. Any school
                  registering with this code will be permanently assigned to your Super
                  Admin account.
                </P14>
              </div>
            </div>

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <FormError
                variant="error"
                title="Unable to generate access code"
                message={submitError}
              />

              <Input
                label="Maximum Uses"
                type="number"
                min={1}
                step={1}
                required
                disabled={isSubmitting}
                value={maxUsesInput}
                onChange={(event) => {
                  setMaxUsesInput(event.target.value);
                  if (fieldErrors.max_uses) {
                    setFieldErrors((prev) => ({ ...prev, max_uses: "" }));
                  }
                }}
                error={fieldErrors.max_uses}
                hint="How many schools can redeem this code before it becomes EXHAUSTED. Backend default is 1 (single school)."
              />

              <div className={styles.expirationBlock}>
                <label htmlFor={checkboxId} className={styles.checkboxRow}>
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={enableExpiration}
                    disabled={isSubmitting}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setEnableExpiration(checked);
                      if (!checked) {
                        setExpiresInDaysInput("");
                        setFieldErrors((prev) => ({ ...prev, expires_in_days: "" }));
                      }
                    }}
                    className={styles.checkbox}
                  />
                  <P14B className={styles.checkboxLabel}>
                    Set an expiration period (days)
                  </P14B>
                </label>

                <P12 className={styles.expirationHint}>
                  Leave unchecked if the code should remain valid until exhausted or
                  revoked.
                </P12>

                {enableExpiration && (
                  <Input
                    label="Expires In (Days)"
                    type="number"
                    min={1}
                    step={1}
                    required
                    disabled={isSubmitting}
                    placeholder="e.g. 14"
                    value={expiresInDaysInput}
                    onChange={(event) => {
                      setExpiresInDaysInput(event.target.value);
                      if (fieldErrors.expires_in_days) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          expires_in_days: "",
                        }));
                      }
                    }}
                    error={fieldErrors.expires_in_days}
                    hint="Number of days from generation before the code expires automatically."
                  />
                )}
              </div>

              <div className={styles.actions}>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSubmitting}
                  onClick={handleRequestClose}
                  className={styles.secondaryActionBtn}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  loadingText="Generating Code..."
                  className={styles.primaryActionBtn}
                >
                  Generate Access Code
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default GenerateAccessCodeModal;
