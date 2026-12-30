import { useEffect, useId, useRef, useState } from "react";
import { normalizeApiError } from "../../api/apiClient";
import {
  MAX_BULK_GENERATION_COUNT,
  formatAccessCodeDateTime,
  generateSchoolAccessCode,
  generateSchoolAccessCodesBulk,
} from "../../api/schoolAccessCodeApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./GenerateAccessCodeModal.module.css";

const SINGLE_USE_RULE_NOTICE =
  "Each access code can be used by only one school. When a school application is approved, the code is permanently assigned to that school and its issuing Super Admin.";

function parseStrictPositiveInt(rawValue) {
  const trimmed =
    typeof rawValue === "string"
      ? rawValue.trim()
      : String(rawValue ?? "").trim();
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
  const [countInput, setCountInput] = useState("1");
  const [enableExpiration, setEnableExpiration] = useState(false);
  const [expiresInDaysInput, setExpiresInDaysInput] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Short-lived in-memory state holding the one-time plaintext response.
  // Cleared automatically on modal close and component unmount.
  const [generatedResult, setGeneratedResult] = useState(null);
  const [copiedKey, setCopiedKey] = useState(""); // "" | "ALL" | String(item.id)
  const [copyUnavailable, setCopyUnavailable] = useState(false);
  const codeInputRefs = useRef(new Map());
  const isSubmittingRef = useRef(false);
  const abortRef = useRef(null);

  const titleId = useId();
  const descriptionId = useId();
  const checkboxId = useId();

  useEffect(() => {
    const refsMap = codeInputRefs.current;
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      refsMap.clear();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (
        event.key === "Escape" &&
        !isSubmitting &&
        typeof onClose === "function"
      ) {
        setGeneratedResult(null);
        setCopiedKey("");
        setCopyUnavailable(false);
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
    setCopiedKey("");
    setCopyUnavailable(false);
    if (typeof onClose === "function") {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting || isSubmittingRef.current) {
      return;
    }

    const nextErrors = {};
    const parsedCount = parseStrictPositiveInt(countInput);
    if (!parsedCount || parsedCount > MAX_BULK_GENERATION_COUNT) {
      nextErrors.count = `Number of codes must be a whole number between 1 and ${MAX_BULK_GENERATION_COUNT}.`;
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
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let normalizedResult;
      if (parsedCount === 1) {
        const single = await generateSchoolAccessCode(
          { expiresInDays: parsedExpiresInDays },
          { signal: controller.signal }
        );
        normalizedResult = {
          count: 1,
          expires_at: single.expires_at,
          security_notice: single.security_notice,
          items: [single],
        };
      } else {
        const bulk = await generateSchoolAccessCodesBulk(
          {
            count: parsedCount,
            expiresInDays: parsedExpiresInDays,
          },
          { signal: controller.signal }
        );
        normalizedResult = {
          count: bulk.count ?? (Array.isArray(bulk.items) ? bulk.items.length : parsedCount),
          expires_at: bulk.expires_at ?? null,
          security_notice: bulk.security_notice,
          items: Array.isArray(bulk.items) ? bulk.items : [],
        };
      }

      setGeneratedResult(normalizedResult);
      setCopiedKey("");
      setCopyUnavailable(false);
      if (typeof onGenerated === "function") {
        onGenerated(normalizedResult);
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setSubmitError(
          normalized.message ||
            "Unable to generate school access codes right now. Please try again."
        );
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function copyPlaintext(text, key, fallbackInput = null) {
    if (!text) {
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
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setCopyUnavailable(false);
    } catch {
      setCopiedKey("");
      setCopyUnavailable(true);
      if (fallbackInput) {
        fallbackInput.focus();
        fallbackInput.select();
      }
    }
  }

  function handleCopyAll() {
    const items = generatedResult?.items || [];
    const allCodes = items.map((item) => item.code).filter(Boolean).join("\n");
    const firstItem = items[0];
    const firstInput = firstItem ? codeInputRefs.current.get(firstItem.id) : null;
    return copyPlaintext(allCodes, "ALL", firstInput);
  }

  function handleSelectInput(itemId) {
    const inputEl = codeInputRefs.current.get(itemId);
    if (inputEl) {
      inputEl.select();
    }
  }

  const generatedItems = Array.isArray(generatedResult?.items)
    ? generatedResult.items
    : [];
  const isMultiple = generatedItems.length > 1;
  const parsedPreviewCount = parseStrictPositiveInt(countInput);
  const submitLabel =
    parsedPreviewCount && parsedPreviewCount > 1
      ? `Generate ${parsedPreviewCount} Access Codes`
      : "Generate Access Code";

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
                    Single-Use Credentials
                  </P12B>
                </span>
                <H4B id={titleId} className={styles.title}>
                  {isMultiple
                    ? `${generatedItems.length} Single-Use Access Codes Generated`
                    : "Single-Use Access Code Generated"}
                </H4B>
              </div>
              {isMultiple && (
                <Button
                  type="button"
                  variant={copiedKey === "ALL" ? "secondary" : "primary"}
                  onClick={handleCopyAll}
                  className={styles.copyAllButton}
                >
                  {copiedKey === "ALL" ? "Copied All Codes" : "Copy All Codes"}
                </Button>
              )}
            </div>

            <FormError
              variant="success"
              title={
                isMultiple
                  ? "Access codes generated and saved"
                  : "Access code generated and saved"
              }
              message={
                generatedResult.security_notice ||
                "These single-use access codes are stored under your Super Admin account and remain visible and copyable in the Access Codes table across all lifecycle statuses."
              }
            />

            <P14 id={descriptionId} className={styles.description}>
              {SINGLE_USE_RULE_NOTICE}
            </P14>

            {copiedKey && (
              <FormError
                variant="success"
                message={
                  copiedKey === "ALL"
                    ? `${generatedItems.length} access codes copied to clipboard. Store or transmit them securely before closing.`
                    : "Access code copied to clipboard. Store or transmit it securely before closing."
                }
              />
            )}

            {copyUnavailable && (
              <FormError
                variant="warning"
                message="Automatic clipboard access is unavailable in this browser context. Select the code(s) below and copy manually (Ctrl+C / Cmd+C)."
              />
            )}

            <div className={styles.codesList} aria-label="Generated access codes">
              {generatedItems.map((item, index) => {
                const inputId = `generated-plaintext-code-${item.id ?? index}`;
                const itemKey = String(item.id ?? index);
                const isCopied = copiedKey === itemKey;

                return (
                  <div key={itemKey} className={styles.secretBox}>
                    <div className={styles.secretHeader}>
                      <label htmlFor={inputId} className={styles.secretLabel}>
                        <P12B className={styles.secretLabelText}>
                          {isMultiple
                            ? `Code #${index + 1}`
                            : "Generated Access Code"}
                        </P12B>
                      </label>
                      <span className={styles.singleUseTag}>
                        <P12B className={styles.singleUseTagText}>
                          1 school application · {item.status}
                        </P12B>
                      </span>
                    </div>

                    <div className={styles.secretRow}>
                      <input
                        ref={(node) => {
                          if (node) {
                            codeInputRefs.current.set(item.id, node);
                          } else {
                            codeInputRefs.current.delete(item.id);
                          }
                        }}
                        id={inputId}
                        type="text"
                        readOnly
                        value={item.code || ""}
                        onClick={() => handleSelectInput(item.id)}
                        onFocus={() => handleSelectInput(item.id)}
                        className={styles.secretInput}
                        aria-label={`Generated plaintext access code ${index + 1}`}
                      />
                      <Button
                        type="button"
                        variant={isCopied ? "secondary" : "primary"}
                        onClick={() =>
                          copyPlaintext(
                            item.code,
                            itemKey,
                            codeInputRefs.current.get(item.id)
                          )
                        }
                        className={styles.copyButton}
                      >
                        {isCopied ? "Copied" : "Copy Code"}
                      </Button>
                    </div>

                    <div className={styles.itemMetaRow}>
                      <P12 className={styles.itemMetaText}>
                        Expiration:{" "}
                        <strong>
                          {item.expires_at
                            ? formatAccessCodeDateTime(item.expires_at)
                            : "No expiration"}
                        </strong>
                      </P12>
                      <P12 className={styles.itemMetaText}>
                        Scope: <strong>Single-use (Your Super Admin account)</strong>
                      </P12>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.actions}>
              <Button
                type="button"
                variant="primary"
                onClick={handleRequestClose}
                className={styles.primaryActionBtn}
              >
                Done
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className={styles.header}>
              <div className={styles.headerCopy}>
                <span className={styles.oneTimePill}>
                  <P12B className={styles.oneTimePillText}>Single-Use Codes</P12B>
                </span>
                <H4B id={titleId} className={styles.title}>
                  Generate School Access Codes
                </H4B>
                <P14 id={descriptionId} className={styles.description}>
                  Create one or more independent single-use registration codes with
                  optional expiration.
                </P14>
              </div>
            </div>

            <div className={styles.policyNotice}>
              <P12B className={styles.policyTitle}>Single-Use &amp; Ownership Rule</P12B>
              <P14 className={styles.policyText}>{SINGLE_USE_RULE_NOTICE}</P14>
            </div>

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <FormError
                variant="error"
                title="Unable to generate access codes"
                message={submitError}
              />

              <Input
                label="Number of Codes to Generate"
                type="number"
                min={1}
                max={MAX_BULK_GENERATION_COUNT}
                step={1}
                required
                disabled={isSubmitting}
                value={countInput}
                onChange={(event) => {
                  setCountInput(event.target.value);
                  if (fieldErrors.count) {
                    setFieldErrors((prev) => ({ ...prev, count: "" }));
                  }
                }}
                error={fieldErrors.count}
                hint={`Generate 1 to ${MAX_BULK_GENERATION_COUNT} distinct single-use access codes in one operation.`}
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
                        setFieldErrors((prev) => ({
                          ...prev,
                          expires_in_days: "",
                        }));
                      }
                    }}
                    className={styles.checkbox}
                  />
                  <P14B className={styles.checkboxLabel}>
                    Set an expiration period (days)
                  </P14B>
                </label>

                <P12 className={styles.expirationHint}>
                  Leave unchecked if the generated code(s) should remain active until
                  redeemed by a school or revoked.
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
                  loadingText="Generating..."
                  className={styles.primaryActionBtn}
                >
                  {submitLabel}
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
