import { useMemo, useState } from "react";
import { REFERENCE_GRADING_BANDS } from "../../api/resultConfigurationApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import GradingBandModal from "./GradingBandModal";
import styles from "./GradingBandsTab.module.css";

function GradingBandsTab({
  bands = [],
  isLoading = false,
  isRefreshing = false,
  loadError = "",
  isMutating = false,
  actionError = "",
  feedback = null,
  onRetry,
  onCreateBand,
  onUpdateBand,
  onDeleteBand,
}) {
  const safeBands = useMemo(() => {
    const list = Array.isArray(bands) ? [...bands] : [];
    return list.sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0) || a.id - b.id
    );
  }, [bands]);

  const [showReference, setShowReference] = useState(false);
  const [modalState, setModalState] = useState(null);
  const [modalError, setModalError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const canDeleteBand = safeBands.length > 1;

  async function handleModalSubmit(values) {
    setModalError("");
    if (modalState?.mode === "edit" && modalState.band?.id) {
      const result = await onUpdateBand?.(modalState.band.id, values);
      if (result?.ok) {
        setModalState(null);
      } else if (result?.error) {
        setModalError(result.error);
      }
      return;
    }

    const result = await onCreateBand?.(values);
    if (result?.ok) {
      setModalState(null);
    } else if (result?.error) {
      setModalError(result.error);
    }
  }

  async function handleQuickReorder(band, nextOrder) {
    if (isMutating || nextOrder < 1 || nextOrder > safeBands.length) {
      return;
    }
    await onUpdateBand?.(band.id, { display_order: nextOrder });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?.id || isMutating || !canDeleteBand) {
      return;
    }
    const result = await onDeleteBand?.(deleteTarget.id);
    if (result?.ok) {
      setDeleteTarget(null);
    }
  }

  return (
    <section
      id="result-config-panel-bands"
      role="tabpanel"
      aria-labelledby="result-config-tab-bands"
      className={styles.card}
    >
      <div className={styles.headerRow}>
        <div className={styles.headerCopy}>
          <H4B className={styles.title}>Result Grading Scale</H4B>
          <P14 className={styles.subtitle}>
            Configure your school’s grade boundaries (0–100), remarks, and
            display order used during future result computations.
          </P14>
        </div>

        <div className={styles.headerActions}>
          <Button
            type="button"
            variant="secondary"
            disabled={isLoading || isMutating}
            onClick={() => setShowReference((prev) => !prev)}
            className={styles.actionBtn}
          >
            {showReference ? "Hide Reference Example" : "View Reference Example"}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={isLoading || isMutating || Boolean(loadError)}
            onClick={() => {
              setModalError("");
              setModalState({ mode: "create", band: null });
            }}
            className={styles.primaryBtn}
          >
            + Add Grading Band
          </Button>
        </div>
      </div>

      <div className={styles.historyNotice} role="note">
        <P12B className={styles.historyNoticeTitle}>
          Historical Results Remain Protected
        </P12B>
        <P12 className={styles.historyNoticeBody}>
          Each computation run preserves an immutable snapshot of its grading
          scale. Editing, reordering, or deleting current grading bands affects
          future result computations only and never changes previously computed
          results or report cards.
        </P12>
      </div>

      {showReference && (
        <div className={styles.referenceBox}>
          <div className={styles.referenceHeader}>
            <P12B className={styles.referenceTitle}>
              Reference Example Only (Not Applied Automatically)
            </P12B>
            <P12 className={styles.referenceHint}>
              Visual guide showing a common A–F grading scale. Add the bands your
              school actually uses below.
            </P12>
          </div>
          <div className={styles.referenceGrid}>
            {REFERENCE_GRADING_BANDS.map((item) => (
              <div key={item.grade} className={styles.referenceChip}>
                <P12B className={styles.refGrade}>{item.grade}</P12B>
                <P12 className={styles.refMeta}>
                  {`${item.min_score}–${item.max_score} • ${item.remark}`}
                </P12>
              </div>
            ))}
          </div>
        </div>
      )}

      {feedback?.message && (
        <FormError
          variant={feedback.variant || "success"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      {actionError && (
        <FormError
          variant="error"
          title="Grading band update failed"
          message={actionError}
        />
      )}

      {loadError ? (
        <div className={styles.errorStack}>
          <FormError
            variant="error"
            title="Unable to load grading bands"
            message={loadError}
          />
          {typeof onRetry === "function" && (
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={onRetry}
                className={styles.actionBtn}
              >
                Retry
              </Button>
            </div>
          )}
        </div>
      ) : isLoading ? (
        <div className={styles.skeletonList} aria-label="Loading grading bands">
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
        </div>
      ) : safeBands.length === 0 ? (
        <div className={styles.emptyBox}>
          <H4B className={styles.emptyTitle}>No Grading Bands Configured</H4B>
          <P14 className={styles.emptyBody}>
            This school has not defined any grading bands yet. Add grading bands
            covering 0–100 before computing student results.
          </P14>
          <div className={styles.emptyAction}>
            <Button
              type="button"
              variant="primary"
              disabled={isMutating}
              onClick={() => {
                setModalError("");
                setModalState({ mode: "create", band: null });
              }}
              className={styles.primaryBtn}
            >
              Add First Grading Band
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  <P12B className={styles.thLabel}>Grade</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Minimum Score</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Maximum Score</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Remark</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Display Order</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Actions</P12B>
                </th>
              </tr>
            </thead>
            <tbody>
              {safeBands.map((band, index) => {
                const isFirst = index === 0;
                const isLast = index === safeBands.length - 1;
                return (
                  <tr key={band.id} className={styles.row}>
                    <td>
                      <span className={styles.gradeBadge}>
                        <P14B className={styles.gradeBadgeText}>
                          {band.grade}
                        </P14B>
                      </span>
                    </td>
                    <td>
                      <P14B className={styles.scoreNum}>{band.min_score}</P14B>
                    </td>
                    <td>
                      <P14B className={styles.scoreNum}>{band.max_score}</P14B>
                    </td>
                    <td>
                      <P14 className={styles.remarkText}>{band.remark}</P14>
                    </td>
                    <td>
                      <div className={styles.orderCell}>
                        <P14B className={styles.orderNum}>
                          {band.display_order}
                        </P14B>
                        <div className={styles.orderArrows}>
                          <button
                            type="button"
                            aria-label={`Move ${band.grade} up`}
                            disabled={isFirst || isMutating || isRefreshing}
                            onClick={() =>
                              handleQuickReorder(band, band.display_order - 1)
                            }
                            className={styles.orderBtn}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${band.grade} down`}
                            disabled={isLast || isMutating || isRefreshing}
                            onClick={() =>
                              handleQuickReorder(band, band.display_order + 1)
                            }
                            className={styles.orderBtn}
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isMutating}
                          onClick={() => {
                            setModalError("");
                            setModalState({ mode: "edit", band });
                          }}
                          className={styles.smallBtn}
                        >
                          Edit
                        </Button>
                        <button
                          type="button"
                          disabled={!canDeleteBand || isMutating}
                          title={
                            canDeleteBand
                              ? `Delete grade ${band.grade}`
                              : "Cannot delete the final remaining grading band"
                          }
                          onClick={() => setDeleteTarget(band)}
                          className={styles.deleteBtn}
                        >
                          <P12B className={styles.deleteBtnText}>Delete</P12B>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && safeBands.length === 1 && (
        <P12 className={styles.singleBandNote}>
          At least one grading band must remain for the school, so deletion of
          the final remaining band is disabled.
        </P12>
      )}

      <GradingBandModal
        key={
          modalState
            ? `${modalState.mode}:${modalState.band?.id ?? "new"}:${safeBands.length}`
            : "closed"
        }
        isOpen={Boolean(modalState)}
        band={modalState?.band || null}
        existingBands={safeBands}
        isSubmitting={isMutating}
        submitError={modalError}
        onSubmit={handleModalSubmit}
        onClose={() => {
          if (!isMutating) {
            setModalError("");
            setModalState(null);
          }
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete Grading Band "${deleteTarget?.grade || ""}"`}
        message={`Are you sure you want to delete grade "${deleteTarget?.grade || ""}" (${deleteTarget?.min_score}–${deleteTarget?.max_score})? Historical computation runs retain their own snapshots, and future computations will use the remaining bands.`}
        confirmLabel="Delete Band"
        confirmVariant="danger"
        isSubmitting={isMutating}
        loadingText="Deleting..."
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isMutating) {
            setDeleteTarget(null);
          }
        }}
      />
    </section>
  );
}

export default GradingBandsTab;
