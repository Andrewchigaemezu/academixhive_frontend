import { useState } from "react";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import {
  canRevokeCode,
  formatAccessCodeDateTime,
  formatIssuerLabel,
} from "../../api/schoolAccessCodeApi";
import styles from "./AccessCodesTable.module.css";

function getStatusBadgeClass(status, styleMap) {
  switch (status) {
    case "ACTIVE":
      return styleMap.statusActive;
    case "RESERVED":
      return styleMap.statusReserved;
    case "REDEEMED":
      return styleMap.statusRedeemed;
    case "REVOKED":
      return styleMap.statusRevoked;
    case "EXPIRED":
      return styleMap.statusExpired;
    default:
      return styleMap.statusExpired;
  }
}

function AccessCodesTable({
  codes = [],
  totalServerItems = 0,
  hasSearchQuery = false,
  hasStatusFilter = false,
  currentUser = null,
  isLoading = false,
  onClearFilters,
  onOpenGenerate,
  onViewDetails,
  onRequestRevoke,
}) {
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  async function handleCopyRowCode(codeValue, id) {
    if (!codeValue) {
      return;
    }
    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        await navigator.clipboard.writeText(codeValue);
        setCopiedCodeId(id);
      }
    } catch {
      // Fall back quietly; user can still select text or open details modal to copy manually
    }
  }

  if (isLoading && codes.length === 0) {
    return (
      <section className={styles.card} aria-label="Loading access codes">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      </section>
    );
  }

  if (totalServerItems === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No access codes found</P14B>
          <P14 className={styles.emptyBody}>
            {hasStatusFilter
              ? "No issued access codes currently match the selected status filter."
              : "You have not generated any school registration access codes yet."}
          </P14>
          <div className={styles.emptyActions}>
            {hasStatusFilter && typeof onClearFilters === "function" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={onClearFilters}
                className={styles.emptyActionBtn}
              >
                Show All Codes
              </Button>
            ) : (
              typeof onOpenGenerate === "function" && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={onOpenGenerate}
                  className={styles.emptyActionBtn}
                >
                  Generate Access Code
                </Button>
              )
            )}
          </div>
        </div>
      </section>
    );
  }

  if (codes.length === 0 && hasSearchQuery) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No matches on this page</P14B>
          <P14 className={styles.emptyBody}>
            Your filter text did not match any access codes loaded on this page. Clear
            the search text or navigate to another page.
          </P14>
          {typeof onClearFilters === "function" && (
            <div className={styles.emptyActions}>
              <Button
                type="button"
                variant="secondary"
                onClick={onClearFilters}
                className={styles.emptyActionBtn}
              >
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={styles.card} aria-label="Issued school access codes table">
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <P12B className={styles.thLabel}>Access Code</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Created</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Expires</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Usage Policy</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Reserved / Redeemed</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Status</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Issuer</P12B>
              </th>
              <th scope="col" className={styles.actionsHeader}>
                <P12B className={styles.thLabel}>Actions</P12B>
              </th>
            </tr>
          </thead>
          <tbody>
            {codes.map((code) => {
              const eligibleForRevoke = canRevokeCode(code, currentUser);
              const pastExpirationNotice =
                code.is_expired === true && code.status === "ACTIVE";
              const lifecycleDateLabel = code.redeemed_at
                ? `Redeemed ${formatAccessCodeDateTime(code.redeemed_at)}`
                : code.reserved_at
                  ? `Reserved ${formatAccessCodeDateTime(code.reserved_at)}`
                  : "Not reserved";

              const isRowCopied = copiedCodeId === code.id;

              return (
                <tr key={code.id} className={styles.row}>
                  <td>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        onClick={() => onViewDetails(code)}
                        className={styles.prefixButton}
                        title="Inspect code details and lifecycle status"
                      >
                        <code className={styles.prefixCode}>
                          {code.code || "Legacy code · Hash-only"}
                        </code>
                      </button>
                      {code.code && (
                        <button
                          type="button"
                          onClick={() => handleCopyRowCode(code.code, code.id)}
                          className={styles.detailsBtn}
                          aria-label={`Copy access code ${code.code}`}
                        >
                          <P12B className={styles.btnText}>
                            {isRowCopied ? "Copied" : "Copy"}
                          </P12B>
                        </button>
                      )}
                    </div>
                  </td>
                  <td>
                    <P14 className={styles.cellText}>
                      {formatAccessCodeDateTime(code.created_at)}
                    </P14>
                  </td>
                  <td>
                    <div className={styles.expiryCell}>
                      <P14 className={styles.cellText}>
                        {code.expires_at
                          ? formatAccessCodeDateTime(code.expires_at)
                          : "No expiration"}
                      </P14>
                      {pastExpirationNotice && (
                        <P12 className={styles.expiredNote}>Time expired</P12>
                      )}
                    </div>
                  </td>
                  <td>
                    <P14B className={styles.numericCell}>1 School</P14B>
                  </td>
                  <td>
                    <P14 className={styles.cellText}>{lifecycleDateLabel}</P14>
                  </td>
                  <td>
                    <span
                      className={`${styles.statusBadge} ${getStatusBadgeClass(
                        code.status,
                        styles
                      )}`}
                    >
                      <P12B className={styles.statusText}>{code.status}</P12B>
                    </span>
                  </td>
                  <td>
                    <P14 className={styles.cellText}>
                      {formatIssuerLabel(code.issuer_id, currentUser)}
                    </P14>
                  </td>
                  <td className={styles.actionsCell}>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        onClick={() => onViewDetails(code)}
                        className={styles.detailsBtn}
                      >
                        <P12B className={styles.btnText}>View Details</P12B>
                      </button>
                      {eligibleForRevoke && (
                        <button
                          type="button"
                          onClick={() => onRequestRevoke(code)}
                          className={styles.revokeBtn}
                        >
                          <P12B className={styles.btnText}>Revoke</P12B>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AccessCodesTable;
