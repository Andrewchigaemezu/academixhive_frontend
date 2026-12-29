import { useEffect, useId, useState } from "react";
import { normalizeApiError } from "../../api/apiClient";
import {
  canRevokeCode,
  formatAccessCodeDateTime,
  formatIssuerLabel,
  getRemainingUses,
  getSchoolAccessCodeById,
} from "../../api/schoolAccessCodeApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import tableStyles from "./AccessCodesTable.module.css";
import styles from "./AccessCodeDetailsModal.module.css";

function AccessCodeDetailsModal({
  codeId = null,
  isOpen = false,
  currentUser = null,
  refreshKey = 0,
  onClose,
  onRequestRevoke,
}) {
  const [localRetryTick, setLocalRetryTick] = useState(0);
  const requestKey = isOpen && codeId ? `${codeId}:${refreshKey}:${localRetryTick}` : "";
  const [detailState, setDetailState] = useState({
    key: "",
    data: null,
    error: "",
  });

  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen || !codeId) {
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    const activeKey = `${codeId}:${refreshKey}:${localRetryTick}`;

    getSchoolAccessCodeById(codeId, { signal: controller.signal })
      .then((data) => {
        if (!cancelled && !controller.signal.aborted) {
          setDetailState({ key: activeKey, data, error: "" });
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !cancelled && !controller.signal.aborted) {
          setDetailState({
            key: activeKey,
            data: null,
            error:
              normalized.message ||
              "Unable to load access code details and redemption history.",
          });
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isOpen, codeId, refreshKey, localRetryTick]);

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

  if (!isOpen || !codeId) {
    return null;
  }

  const isLoading = Boolean(requestKey) && detailState.key !== requestKey;
  const errorMessage = detailState.key === requestKey ? detailState.error : "";
  const detail = detailState.key === requestKey ? detailState.data : null;

  const remaining = getRemainingUses(detail);
  const redemptions = Array.isArray(detail?.redemptions) ? detail.redemptions : [];
  const eligibleForRevoke = canRevokeCode(detail, currentUser);
  const pastExpirationNotice =
    detail?.is_expired === true && detail?.status === "ACTIVE";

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
            <P12B className={styles.eyebrow}>Access Code Inspection</P12B>
            <H4B id={titleId} className={styles.title}>
              {detail?.code_prefix || `Code ID ${codeId}`}
            </H4B>
            <P14 id={descriptionId} className={styles.subtitle}>
              Inspect lifecycle metadata and verified school redemptions. Full plaintext
              codes are never stored after generation.
            </P14>
          </div>

          {detail?.status && (
            <span
              className={`${tableStyles.statusBadge} ${
                detail.status === "ACTIVE"
                  ? tableStyles.statusActive
                  : detail.status === "EXHAUSTED"
                    ? tableStyles.statusExhausted
                    : detail.status === "REVOKED"
                      ? tableStyles.statusRevoked
                      : tableStyles.statusExpired
              }`}
            >
              <P12B className={tableStyles.statusText}>{detail.status}</P12B>
            </span>
          )}
        </div>

        <div className={styles.body}>
          {isLoading ? (
            <div className={styles.skeletonGroup} aria-label="Loading access code details">
              <div className={styles.skeletonCard} />
              <div className={styles.skeletonCard} />
            </div>
          ) : errorMessage ? (
            <div className={styles.errorState}>
              <FormError
                variant="error"
                title="Unable to retrieve code details"
                message={errorMessage}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => setLocalRetryTick((t) => t + 1)}
                className={styles.retryBtn}
              >
                Retry
              </Button>
            </div>
          ) : detail ? (
            <>
              {pastExpirationNotice && (
                <FormError
                  variant="warning"
                  title="Code past expiration timestamp"
                  message="This code's backend status is ACTIVE, but its expiration date has passed (is_expired = true), so it can no longer be redeemed."
                />
              )}

              <section className={styles.section} aria-label="Code metadata">
                <P12B className={styles.sectionHeading}>Code Metadata</P12B>
                <dl className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Code ID</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>{detail.id}</P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Code Prefix</P12>
                    </dt>
                    <dd>
                      <code className={styles.monoValue}>{detail.code_prefix}</code>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Issuer</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {formatIssuerLabel(detail.issuer_id, currentUser)}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Eligibility</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>
                        {detail.is_eligible
                          ? "Eligible for registration"
                          : "Not eligible for future redemptions"}
                      </P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Maximum Uses</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>{detail.max_uses}</P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Times Redeemed</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>{detail.times_redeemed}</P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Remaining Uses</P12>
                    </dt>
                    <dd>
                      <P14B className={styles.infoValue}>
                        {remaining !== null ? remaining : "—"}
                      </P14B>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Created At</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {formatAccessCodeDateTime(detail.created_at)}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Expiration Date</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {detail.expires_at
                          ? formatAccessCodeDateTime(detail.expires_at)
                          : "No expiration"}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.infoItem}>
                    <dt>
                      <P12 className={styles.infoLabel}>Last Redemption</P12>
                    </dt>
                    <dd>
                      <P14 className={styles.infoValue}>
                        {detail.last_redeemed_at
                          ? formatAccessCodeDateTime(detail.last_redeemed_at)
                          : "Not yet redeemed"}
                      </P14>
                    </dd>
                  </div>

                  {(detail.revoked_at || detail.status === "REVOKED") && (
                    <>
                      <div className={styles.infoItem}>
                        <dt>
                          <P12 className={styles.infoLabel}>Revoked At</P12>
                        </dt>
                        <dd>
                          <P14 className={styles.infoValue}>
                            {formatAccessCodeDateTime(detail.revoked_at)}
                          </P14>
                        </dd>
                      </div>

                      <div className={`${styles.infoItem} ${styles.infoItemWide}`}>
                        <dt>
                          <P12 className={styles.infoLabel}>Revocation Reason</P12>
                        </dt>
                        <dd>
                          <P14 className={styles.infoValue}>
                            {detail.revocation_reason || "No reason recorded"}
                          </P14>
                        </dd>
                      </div>
                    </>
                  )}
                </dl>
              </section>

              <section className={styles.section} aria-label="Redemption history">
                <div className={styles.sectionTitleRow}>
                  <P12B className={styles.sectionHeading}>Redemption History</P12B>
                  <P12 className={styles.redemptionCount}>
                    {redemptions.length}{" "}
                    {redemptions.length === 1 ? "redemption" : "redemptions"}
                  </P12>
                </div>

                {redemptions.length === 0 ? (
                  <div className={styles.emptyRedemptions}>
                    <P14 className={styles.emptyText}>
                      No schools have redeemed this access code yet.
                    </P14>
                  </div>
                ) : (
                  <div className={styles.redemptionList}>
                    {redemptions.map((entry) => (
                      <article key={entry.id} className={styles.redemptionCard}>
                        <div className={styles.redemptionHeader}>
                          <P14B className={styles.schoolName}>
                            {entry.school_name || `School #${entry.school_id}`}
                          </P14B>
                          <P12 className={styles.redeemedDate}>
                            {formatAccessCodeDateTime(entry.redeemed_at)}
                          </P12>
                        </div>
                        <div className={styles.redemptionMeta}>
                          <P12 className={styles.redemptionMetaText}>
                            School ID: <strong>{entry.school_id}</strong>
                          </P12>
                          <P12 className={styles.redemptionMetaText}>
                            Applicant Email:{" "}
                            <strong>{entry.applicant_email || "—"}</strong>
                          </P12>
                          {entry.application_id && (
                            <P12 className={styles.redemptionMetaText}>
                              Application ID: <strong>{entry.application_id}</strong>
                            </P12>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>

        <div className={styles.footer}>
          {detail && eligibleForRevoke && typeof onRequestRevoke === "function" && (
            <Button
              type="button"
              variant="primary"
              onClick={() => onRequestRevoke(detail)}
              className={styles.revokeBtn}
            >
              Revoke Access Code
            </Button>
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
    </div>
  );
}

export default AccessCodeDetailsModal;
