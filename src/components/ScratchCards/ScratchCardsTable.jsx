import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import {
  formatScratchCardDateTime,
  formatScratchCardSerial,
  MAX_SCRATCH_CARD_REPRINT_BATCH,
  SCRATCH_CARD_STATUSES,
} from "../../api/scratchCardsApi";
import styles from "./ScratchCardsTable.module.css";

function getStatusBadgeClass(status) {
  if (status === SCRATCH_CARD_STATUSES.ACTIVE) {
    return styles.statusActive;
  }
  if (status === SCRATCH_CARD_STATUSES.REVOKED) {
    return styles.statusRevoked;
  }
  return styles.statusNeutral;
}

function ScratchCardsTable({
  cards = [],
  totalLoadedOnPage = 0,
  hasFilters = false,
  selectedCardIds = [],
  isLoading = false,
  isMutatingId = null,
  reprintLoading = false,
  onToggleSelectCard,
  onToggleSelectAllActive,
  onClearSelection,
  onReprintSelected,
  onClearFilters,
  onOpenGenerate,
  onViewDetails,
  onPrintSingle,
  onRequestReplace,
  onRequestRevoke,
}) {
  const safeCards = Array.isArray(cards) ? cards : [];
  const selectedSet = new Set(selectedCardIds);
  const selectableActiveCards = safeCards.filter(
    (card) => card?.status === SCRATCH_CARD_STATUSES.ACTIVE
  );
  const allActiveSelected =
    selectableActiveCards.length > 0 &&
    selectableActiveCards.every((card) => selectedSet.has(card.id));

  if (isLoading && safeCards.length === 0) {
    return (
      <section className={styles.card} aria-label="Loading scratch cards">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      </section>
    );
  }

  if (totalLoadedOnPage === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No scratch cards found</P14B>
          <P14 className={styles.emptyBody}>
            {hasFilters
              ? "No scratch cards matched the selected school, session, term, class, or status filters."
              : "No scratch cards have been generated for the selected school yet."}
          </P14>
          <div className={styles.emptyActions}>
            {hasFilters && typeof onClearFilters === "function" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={onClearFilters}
                className={styles.emptyActionBtn}
              >
                Reset Filters
              </Button>
            ) : null}
            {typeof onOpenGenerate === "function" && (
              <Button
                type="button"
                variant="primary"
                onClick={onOpenGenerate}
                className={styles.emptyActionBtn}
              >
                Generate Scratch Cards
              </Button>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (safeCards.length === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No matches on this page</P14B>
          <P14 className={styles.emptyBody}>
            Your search text did not match any scratch cards loaded on this page.
            Clear the search query or navigate to another page.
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
    <section className={styles.card} aria-label="Scratch cards management table">
      {selectedCardIds.length > 0 && (
        <div className={styles.selectionBar}>
          <P12B className={styles.selectionText}>
            {selectedCardIds.length} active card
            {selectedCardIds.length === 1 ? "" : "s"} selected (max{" "}
            {MAX_SCRATCH_CARD_REPRINT_BATCH} per batch)
          </P12B>
          <div className={styles.selectionActions}>
            <Button
              type="button"
              variant="ghost"
              disabled={reprintLoading}
              onClick={onClearSelection}
              className={styles.selectionBtn}
            >
              Clear Selection
            </Button>
            <Button
              type="button"
              variant="primary"
              isLoading={reprintLoading}
              loadingText="Preparing Print..."
              onClick={onReprintSelected}
              className={styles.selectionBtn}
            >
              Print Selected ({selectedCardIds.length})
            </Button>
          </div>
        </div>
      )}

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.checkboxCol}>
                <input
                  type="checkbox"
                  aria-label="Select all active scratch cards on this page"
                  checked={allActiveSelected}
                  disabled={selectableActiveCards.length === 0}
                  onChange={() =>
                    onToggleSelectAllActive?.(
                      selectableActiveCards.map((c) => c.id),
                      !allActiveSelected
                    )
                  }
                  className={styles.checkbox}
                />
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Serial / Card</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Student</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Class Scope</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Session &amp; Term</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Usage History</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Status</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Created</P12B>
              </th>
              <th scope="col" className={styles.actionsHeader}>
                <P12B className={styles.thLabel}>Actions</P12B>
              </th>
            </tr>
          </thead>
          <tbody>
            {safeCards.map((card) => {
              const isActive = card.status === SCRATCH_CARD_STATUSES.ACTIVE;
              const isSelected = selectedSet.has(card.id);
              const isRowMutating = isMutatingId === card.id;
              const usageCount = Number(card.usage_count ?? 0);

              return (
                <tr key={card.id} className={styles.row}>
                  <td className={styles.checkboxCol}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${formatScratchCardSerial(card.id)}`}
                      checked={isSelected}
                      disabled={!isActive}
                      onChange={() => onToggleSelectCard?.(card.id)}
                      className={styles.checkbox}
                    />
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => onViewDetails?.(card.id)}
                      className={styles.serialButton}
                    >
                      <span className={styles.serialText}>
                        {formatScratchCardSerial(card.id)}
                      </span>
                      <P12 className={styles.cardIdSubtext}>
                        ID #{card.id} • {card.school_name || `School #${card.school_id}`}
                      </P12>
                    </button>
                  </td>

                  <td>
                    <div className={styles.cellStack}>
                      <P14B className={styles.primaryCellText}>
                        {card.student_name || `Student #${card.student_id}`}
                      </P14B>
                      <P12 className={styles.secondaryCellText}>
                        {card.registration_number || "No reg number"}
                      </P12>
                    </div>
                  </td>

                  <td>
                    <P14 className={styles.primaryCellText}>
                      {card.class_name || `Class #${card.school_class_id}`}
                    </P14>
                  </td>

                  <td>
                    <div className={styles.cellStack}>
                      <P14 className={styles.primaryCellText}>
                        {card.session_name || `Session #${card.academic_session_id}`}
                      </P14>
                      <P12 className={styles.secondaryCellText}>
                        {card.term_name || `Term #${card.academic_term_id}`}
                      </P12>
                    </div>
                  </td>

                  <td>
                    <div className={styles.cellStack}>
                      <P14B className={styles.primaryCellText}>
                        {usageCount === 0
                          ? "Unused (0 checks)"
                          : `${usageCount} check${usageCount === 1 ? "" : "s"}`}
                      </P14B>
                      <P12 className={styles.secondaryCellText}>
                        {card.last_used_at
                          ? `Last: ${formatScratchCardDateTime(card.last_used_at)}`
                          : "Never redeemed"}
                      </P12>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`${styles.statusBadge} ${getStatusBadgeClass(card.status)}`}
                    >
                      <P12B className={styles.statusText}>{card.status}</P12B>
                    </span>
                  </td>

                  <td>
                    <div className={styles.cellStack}>
                      <P12 className={styles.primaryCellText}>
                        {formatScratchCardDateTime(card.created_at)}
                      </P12>
                      <P12 className={styles.secondaryCellText}>
                        {card.created_by_name || "Platform Admin"}
                      </P12>
                    </div>
                  </td>

                  <td className={styles.actionsCell}>
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        onClick={() => onViewDetails?.(card.id)}
                        className={styles.rowBtn}
                      >
                        <P12B className={styles.rowBtnText}>Details</P12B>
                      </button>

                      {isActive && (
                        <>
                          <button
                            type="button"
                            disabled={reprintLoading || isRowMutating}
                            onClick={() => onPrintSingle?.(card)}
                            className={`${styles.rowBtn} ${styles.rowBtnPrimary}`}
                          >
                            <P12B className={styles.rowBtnText}>Print</P12B>
                          </button>

                          <button
                            type="button"
                            disabled={isRowMutating}
                            onClick={() => onRequestReplace?.(card)}
                            className={styles.rowBtn}
                          >
                            <P12B className={styles.rowBtnText}>Replace</P12B>
                          </button>

                          <button
                            type="button"
                            disabled={isRowMutating}
                            onClick={() => onRequestRevoke?.(card)}
                            className={`${styles.rowBtn} ${styles.rowBtnDanger}`}
                          >
                            <P12B className={styles.rowBtnText}>Revoke</P12B>
                          </button>
                        </>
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

export default ScratchCardsTable;
