import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import TermFormModal from "./TermFormModal";
import styles from "./AcademicTerms.module.css";

function AcademicTerms({
  sessions = [],
  selectedSession = null,
  terms = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isMutating = false,
  feedback = null,
  onSelectSession,
  onCreateTerm,
  onUpdateTerm,
  onActivateTerm,
  onDeactivateTerm,
  onDeleteTerm,
  onRetry,
}) {
  const [modalState, setModalState] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeTerms = useMemo(() => (Array.isArray(terms) ? terms : []), [terms]);
  const activeTerm = useMemo(
    () => safeTerms.find((t) => t?.is_active === true) || null,
    [safeTerms]
  );

  async function handleModalSubmit(payload) {
    if (modalState?.mode === "edit" && modalState.term?.id) {
      await onUpdateTerm(modalState.term.id, payload);
    } else if (selectedSession?.id) {
      await onCreateTerm(selectedSession.id, payload);
    }
    setModalState(null);
  }

  async function handleConfirmAction() {
    if (!confirmState?.term?.id) {
      return;
    }
    const { action, term } = confirmState;
    if (action === "activate") {
      await onActivateTerm(term);
    } else if (action === "deactivate") {
      await onDeactivateTerm(term);
    } else if (action === "delete") {
      await onDeleteTerm(term);
    }
    setConfirmState(null);
  }

  if (safeSessions.length === 0 && !isLoading && !errorMessage) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Create an Academic Session first</H4B>
        <P14 className={styles.emptyBody}>
          Academic terms belong to a parent academic session. Create a session before
          adding terms.
        </P14>
        <Link to="/dashboard/academic/sessions" className={styles.ctaLink}>
          <P14B className={styles.ctaLinkText}>Go to Academic Sessions</P14B>
        </Link>
      </section>
    );
  }

  return (
    <div className={styles.container}>
      {feedback?.message && (
        <FormError
          variant={feedback.type === "success" ? "success" : "error"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      <div className={styles.toolbarCard}>
        <div className={styles.sessionPicker}>
          <label htmlFor="terms-session-select" className={styles.pickerLabel}>
            <P12B className={styles.pickerLabelText}>Academic Session:</P12B>
          </label>
          <select
            id="terms-session-select"
            value={selectedSession?.id || ""}
            onChange={(event) => onSelectSession(Number(event.target.value))}
            className={styles.select}
          >
            {safeSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.start_date} to {s.end_date})
                {s.is_active ? " — Active" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.toolbarActions}>
          <Button
            type="button"
            variant="secondary"
            isLoading={isRefreshing}
            loadingText="Refreshing..."
            onClick={onRetry}
            className={styles.compactBtn}
          >
            Refresh
          </Button>
          {selectedSession && (
            <Button
              type="button"
              variant="primary"
              onClick={() => setModalState({ mode: "create", term: null })}
              className={styles.compactBtn}
            >
              + Add Term
            </Button>
          )}
        </div>
      </div>

      {selectedSession && (
        <div className={styles.sessionBanner}>
          <div className={styles.bannerCopy}>
            <P12B className={styles.bannerLabel}>
              Session Date Bounds: {selectedSession.start_date} to{" "}
              {selectedSession.end_date}
            </P12B>
            <P12 className={styles.bannerSub}>
              {activeTerm
                ? `Active Term: Term ${activeTerm.term_number} (${activeTerm.name})`
                : "No active term selected in this session yet."}
            </P12>
          </div>
          <span
            className={`${styles.statusBadge} ${
              selectedSession.is_active ? styles.statusActive : styles.statusInactive
            }`}
          >
            <P12B className={styles.statusText}>
              {selectedSession.is_active ? "Active Session" : "Inactive Session"}
            </P12B>
          </span>
        </div>
      )}

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load academic terms"
            message={errorMessage}
          />
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : isLoading && safeTerms.length === 0 ? (
        <div className={styles.skeletonStack} aria-label="Loading academic terms">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      ) : safeTerms.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>No terms in this session</H4B>
          <P14 className={styles.emptyBody}>
            Add Term 1, Term 2, or Term 3 within {selectedSession?.name}’s date range.
          </P14>
          {selectedSession && (
            <Button
              type="button"
              variant="primary"
              onClick={() => setModalState({ mode: "create", term: null })}
            >
              Add First Term
            </Button>
          )}
        </section>
      ) : (
        <section className={styles.tableCard} aria-label="Academic terms list">
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">
                    <P12B className={styles.thText}>Order</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Term Name</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Start Date</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>End Date</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Status</P12B>
                  </th>
                  <th scope="col" className={styles.actionsHeader}>
                    <P12B className={styles.thText}>Actions</P12B>
                  </th>
                </tr>
              </thead>
              <tbody>
                {safeTerms.map((term) => (
                  <tr key={term.id} className={styles.row}>
                    <td>
                      <span className={styles.orderPill}>
                        <P12B className={styles.orderText}>Term {term.term_number}</P12B>
                      </span>
                    </td>
                    <td>
                      <P14B className={styles.entityName}>{term.name}</P14B>
                    </td>
                    <td>
                      <P14 className={styles.cellText}>{term.start_date}</P14>
                    </td>
                    <td>
                      <P14 className={styles.cellText}>{term.end_date}</P14>
                    </td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          term.is_active ? styles.statusActive : styles.statusInactive
                        }`}
                      >
                        <P12B className={styles.statusText}>
                          {term.is_active ? "Active" : "Inactive"}
                        </P12B>
                      </span>
                    </td>
                    <td className={styles.actionsCell}>
                      <div className={styles.actionGroup}>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => setModalState({ mode: "edit", term })}
                          className={styles.rowBtn}
                        >
                          <P12B className={styles.rowBtnText}>Edit</P12B>
                        </button>

                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            setConfirmState({
                              action: term.is_active ? "deactivate" : "activate",
                              term,
                            })
                          }
                          className={`${styles.rowBtn} ${
                            term.is_active ? styles.warnBtn : styles.successBtn
                          }`}
                        >
                          <P12B className={styles.rowBtnText}>
                            {term.is_active ? "Deactivate" : "Set Active"}
                          </P12B>
                        </button>

                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            setConfirmState({ action: "delete", term })
                          }
                          className={`${styles.rowBtn} ${styles.dangerBtn}`}
                        >
                          <P12B className={styles.rowBtnText}>Delete</P12B>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <TermFormModal
        isOpen={Boolean(modalState)}
        mode={modalState?.mode || "create"}
        parentSession={selectedSession}
        initialTerm={modalState?.term || null}
        onSubmit={handleModalSubmit}
        onClose={() => setModalState(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.action === "activate"
            ? `Activate ${confirmState.term?.name}?`
            : confirmState?.action === "deactivate"
              ? `Deactivate ${confirmState.term?.name}?`
              : `Delete ${confirmState?.term?.name || "term"}?`
        }
        message={
          confirmState?.action === "activate"
            ? "Activating this term automatically marks any currently active term in this academic session as inactive."
            : confirmState?.action === "deactivate"
              ? "Deactivating this term leaves no active term in this session until another is activated."
              : "Deletion succeeds only if no placements, teacher assignments, offerings, or result runs depend on this term."
        }
        confirmLabel={
          confirmState?.action === "activate"
            ? "Activate Term"
            : confirmState?.action === "deactivate"
              ? "Deactivate Term"
              : "Delete Term"
        }
        confirmVariant={confirmState?.action === "delete" ? "danger" : "primary"}
        isSubmitting={isMutating}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

export default AcademicTerms;
