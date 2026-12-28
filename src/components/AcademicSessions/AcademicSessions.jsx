import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAcademicTerms } from "../../api/academicSetupApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import SessionFormModal from "./SessionFormModal";
import styles from "./AcademicSessions.module.css";

function AcademicSessions({
  sessions = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isMutating = false,
  feedback = null,
  onCreateSession,
  onUpdateSession,
  onActivateSession,
  onDeactivateSession,
  onDeleteSession,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalState, setModalState] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [expandedSessionId, setExpandedSessionId] = useState(null);
  const [termsBySession, setTermsBySession] = useState({});
  const [loadingTermsForId, setLoadingTermsForId] = useState(null);
  const [termsErrorBySession, setTermsErrorBySession] = useState({});

  const safeSessions = useMemo(
    () => (Array.isArray(sessions) ? sessions : []),
    [sessions]
  );

  const activeSession = useMemo(
    () => safeSessions.find((s) => s?.is_active === true) || null,
    [safeSessions]
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeSessions.filter((s) => {
      if (statusFilter === "active" && !s?.is_active) {
        return false;
      }
      if (statusFilter === "inactive" && s?.is_active) {
        return false;
      }
      if (q && !String(s?.name || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [safeSessions, searchQuery, statusFilter]);

  async function handleToggleAssociatedTerms(sessionId) {
    if (expandedSessionId === sessionId) {
      setExpandedSessionId(null);
      return;
    }

    setExpandedSessionId(sessionId);
    setLoadingTermsForId(sessionId);
    setTermsErrorBySession((prev) => ({ ...prev, [sessionId]: "" }));

    try {
      const terms = await getAcademicTerms(sessionId);
      setTermsBySession((prev) => ({
        ...prev,
        [sessionId]: Array.isArray(terms) ? terms : [],
      }));
    } catch (error) {
      setTermsErrorBySession((prev) => ({
        ...prev,
        [sessionId]: error?.message || "Unable to load terms for this session.",
      }));
    } finally {
      setLoadingTermsForId(null);
    }
  }

  async function handleModalSubmit(payload) {
    if (modalState?.mode === "edit" && modalState.session?.id) {
      await onUpdateSession(modalState.session.id, payload);
    } else {
      await onCreateSession(payload);
    }
    setModalState(null);
  }

  async function handleConfirmAction() {
    if (!confirmState?.session?.id) {
      return;
    }
    const { action, session } = confirmState;
    if (action === "activate") {
      await onActivateSession(session);
    } else if (action === "deactivate") {
      await onDeactivateSession(session);
    } else if (action === "delete") {
      await onDeleteSession(session);
    }
    setConfirmState(null);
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

      {activeSession && (
        <div className={styles.activeCallout} role="status">
          <div className={styles.activeCalloutCopy}>
            <P12B className={styles.calloutEyebrow}>Active Academic Session</P12B>
            <P14B className={styles.calloutTitle}>{activeSession.name}</P14B>
            <P12 className={styles.calloutDates}>
              {activeSession.start_date} to {activeSession.end_date}
            </P12>
          </div>
          <Link
            to={`/dashboard/academic/terms?sessionId=${activeSession.id}`}
            className={styles.calloutLink}
          >
            <P12B className={styles.calloutLinkText}>Manage Terms →</P12B>
          </Link>
        </div>
      )}

      <div className={styles.toolbarCard}>
        <div className={styles.toolbarLeft}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sessions by name..."
            aria-label="Search academic sessions"
            className={styles.searchInput}
          />
          <div className={styles.filterGroup} role="group" aria-label="Session status filter">
            {[
              { key: "all", label: "All" },
              { key: "active", label: "Active" },
              { key: "inactive", label: "Inactive" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`${styles.filterTab} ${
                  statusFilter === tab.key ? styles.filterTabActive : ""
                }`}
              >
                <P12B className={styles.filterTabText}>{tab.label}</P12B>
              </button>
            ))}
          </div>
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
          <Button
            type="button"
            variant="primary"
            onClick={() => setModalState({ mode: "create", session: null })}
            className={styles.compactBtn}
          >
            + New Session
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load academic sessions"
            message={errorMessage}
          />
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : isLoading && safeSessions.length === 0 ? (
        <div className={styles.skeletonStack} aria-label="Loading academic sessions">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      ) : safeSessions.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>No academic sessions yet</H4B>
          <P14 className={styles.emptyBody}>
            Create your school’s first academic session to define term dates and organize
            classes.
          </P14>
          <Button
            type="button"
            variant="primary"
            onClick={() => setModalState({ mode: "create", session: null })}
          >
            Create First Session
          </Button>
        </section>
      ) : filteredSessions.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>No matching sessions</H4B>
          <P14 className={styles.emptyBody}>
            Adjust your search text or status filter to see available sessions.
          </P14>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
          >
            Reset Filters
          </Button>
        </section>
      ) : (
        <section className={styles.tableCard} aria-label="Academic sessions list">
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">
                    <P12B className={styles.thText}>Session Name</P12B>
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
                {filteredSessions.map((session) => {
                  const isExpanded = expandedSessionId === session.id;
                  const associatedTerms = termsBySession[session.id] || [];
                  const termErr = termsErrorBySession[session.id] || "";

                  return (
                    <tr key={session.id} className={styles.row}>
                      <td>
                        <div className={styles.nameCell}>
                          <P14B className={styles.entityName}>{session.name}</P14B>
                          <button
                            type="button"
                            onClick={() => handleToggleAssociatedTerms(session.id)}
                            className={styles.termsToggleBtn}
                          >
                            <P12 className={styles.termsToggleText}>
                              {isExpanded ? "Hide terms ▲" : "Preview terms ▼"}
                            </P12>
                          </button>

                          {isExpanded && (
                            <div className={styles.termsPreview}>
                              {loadingTermsForId === session.id ? (
                                <P12 className={styles.previewNote}>Loading terms...</P12>
                              ) : termErr ? (
                                <P12 className={styles.previewError}>{termErr}</P12>
                              ) : associatedTerms.length === 0 ? (
                                <P12 className={styles.previewNote}>
                                  No terms created in this session yet.
                                </P12>
                              ) : (
                                <ul className={styles.previewList}>
                                  {associatedTerms.map((term) => (
                                    <li key={term.id} className={styles.previewItem}>
                                      <P12B className={styles.previewItemName}>
                                        Term {term.term_number}: {term.name}
                                      </P12B>
                                      <P12 className={styles.previewItemMeta}>
                                        ({term.start_date} – {term.end_date})
                                        {term.is_active ? " • Active" : ""}
                                      </P12>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <P14 className={styles.cellText}>{session.start_date}</P14>
                      </td>
                      <td>
                        <P14 className={styles.cellText}>{session.end_date}</P14>
                      </td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            session.is_active ? styles.statusActive : styles.statusInactive
                          }`}
                        >
                          <P12B className={styles.statusText}>
                            {session.is_active ? "Active" : "Inactive"}
                          </P12B>
                        </span>
                      </td>
                      <td className={styles.actionsCell}>
                        <div className={styles.actionGroup}>
                          <Link
                            to={`/dashboard/academic/terms?sessionId=${session.id}`}
                            className={styles.linkBtn}
                          >
                            <P12B className={styles.linkBtnText}>Terms</P12B>
                          </Link>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              setModalState({ mode: "edit", session })
                            }
                            className={styles.rowBtn}
                          >
                            <P12B className={styles.rowBtnText}>Edit</P12B>
                          </button>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              setConfirmState({
                                action: session.is_active ? "deactivate" : "activate",
                                session,
                              })
                            }
                            className={`${styles.rowBtn} ${
                              session.is_active ? styles.warnBtn : styles.successBtn
                            }`}
                          >
                            <P12B className={styles.rowBtnText}>
                              {session.is_active ? "Deactivate" : "Set Active"}
                            </P12B>
                          </button>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              setConfirmState({ action: "delete", session })
                            }
                            className={`${styles.rowBtn} ${styles.dangerBtn}`}
                          >
                            <P12B className={styles.rowBtnText}>Delete</P12B>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <SessionFormModal
        isOpen={Boolean(modalState)}
        mode={modalState?.mode || "create"}
        initialSession={modalState?.session || null}
        onSubmit={handleModalSubmit}
        onClose={() => setModalState(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.action === "activate"
            ? `Activate ${confirmState.session?.name}?`
            : confirmState?.action === "deactivate"
              ? `Deactivate ${confirmState.session?.name}?`
              : `Delete ${confirmState?.session?.name || "session"}?`
        }
        message={
          confirmState?.action === "activate"
            ? "Activating this session automatically marks any currently active session for this school as inactive."
            : confirmState?.action === "deactivate"
              ? "Deactivating this session leaves no active session until another is activated."
              : "Deletion only succeeds if no academic terms, classes, enrollments, or result runs depend on this session."
        }
        confirmLabel={
          confirmState?.action === "activate"
            ? "Activate Session"
            : confirmState?.action === "deactivate"
              ? "Deactivate Session"
              : "Delete Session"
        }
        confirmVariant={confirmState?.action === "delete" ? "danger" : "primary"}
        isSubmitting={isMutating}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

export default AcademicSessions;
