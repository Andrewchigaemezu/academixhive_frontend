import { useMemo, useState } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import SubjectFormModal from "./SubjectFormModal";
import styles from "./AcademicSubjects.module.css";

function AcademicSubjects({
  subjects = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isMutating = false,
  feedback = null,
  onCreateSubject,
  onUpdateSubject,
  onDeleteSubject,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [modalState, setModalState] = useState(null);
  const [inspectSubject, setInspectSubject] = useState(null);
  const [confirmDeleteSubject, setConfirmDeleteSubject] = useState(null);

  const safeSubjects = useMemo(
    () => (Array.isArray(subjects) ? subjects : []),
    [subjects]
  );

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeSubjects.filter((subj) => {
      if (statusFilter === "active" && subj?.is_active === false) {
        return false;
      }
      if (statusFilter === "inactive" && subj?.is_active !== false) {
        return false;
      }
      if (q) {
        const matchName = String(subj?.name || "").toLowerCase().includes(q);
        const matchCode = String(subj?.code || "").toLowerCase().includes(q);
        if (!matchName && !matchCode) {
          return false;
        }
      }
      return true;
    });
  }, [safeSubjects, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSubjects.length / pageSize));
  const effectivePage = Math.min(page, totalPages);
  const paginatedSubjects = useMemo(() => {
    const start = (effectivePage - 1) * pageSize;
    return filteredSubjects.slice(start, start + pageSize);
  }, [filteredSubjects, effectivePage, pageSize]);

  async function handleModalSubmit(payload) {
    if (modalState?.mode === "edit" && modalState.subject?.id) {
      await onUpdateSubject(modalState.subject.id, payload);
    } else {
      await onCreateSubject(payload);
    }
    setModalState(null);
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteSubject?.id) {
      return;
    }
    await onDeleteSubject(confirmDeleteSubject);
    setConfirmDeleteSubject(null);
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
        <div className={styles.toolbarLeft}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search subjects by name or code..."
            aria-label="Search school subjects"
            className={styles.searchInput}
          />
          <div className={styles.filterGroup} role="group" aria-label="Subject status filter">
            {[
              { key: "all", label: "All" },
              { key: "active", label: "Active" },
              { key: "inactive", label: "Inactive" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={statusFilter === tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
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
            onClick={() => setModalState({ mode: "create", subject: null })}
            className={styles.compactBtn}
          >
            + Add Subject
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load subjects"
            message={errorMessage}
          />
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : isLoading && safeSubjects.length === 0 ? (
        <div className={styles.skeletonStack} aria-label="Loading subjects">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      ) : safeSubjects.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>No subjects configured yet</H4B>
          <P14 className={styles.emptyBody}>
            Add subjects taught in this school (such as Mathematics, English Language, or
            Biology) to build your subject catalog.
          </P14>
          <Button
            type="button"
            variant="primary"
            onClick={() => setModalState({ mode: "create", subject: null })}
          >
            Add First Subject
          </Button>
        </section>
      ) : filteredSubjects.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>No matching subjects</H4B>
          <P14 className={styles.emptyBody}>
            Clear your search or status filter to view all subjects in this school.
          </P14>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setPage(1);
            }}
          >
            Reset Filters
          </Button>
        </section>
      ) : (
        <>
          <section className={styles.tableCard} aria-label="Subjects catalog list">
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">
                      <P12B className={styles.thText}>Subject Name</P12B>
                    </th>
                    <th scope="col">
                      <P12B className={styles.thText}>Code</P12B>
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
                  {paginatedSubjects.map((subject) => (
                    <tr key={subject.id} className={styles.row}>
                      <td>
                        <P14B className={styles.entityName}>{subject.name}</P14B>
                      </td>
                      <td>
                        {subject.code ? (
                          <span className={styles.codePill}>
                            <P12B className={styles.codePillText}>{subject.code}</P12B>
                          </span>
                        ) : (
                          <P14 className={styles.cellMuted}>—</P14>
                        )}
                      </td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            subject.is_active !== false
                              ? styles.statusActive
                              : styles.statusInactive
                          }`}
                        >
                          <P12B className={styles.statusText}>
                            {subject.is_active !== false ? "Active" : "Inactive"}
                          </P12B>
                        </span>
                      </td>
                      <td className={styles.actionsCell}>
                        <div className={styles.actionGroup}>
                          <button
                            type="button"
                            onClick={() => setInspectSubject(subject)}
                            className={styles.rowBtn}
                          >
                            <P12B className={styles.rowBtnText}>Details</P12B>
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              setModalState({ mode: "edit", subject })
                            }
                            className={styles.rowBtn}
                          >
                            <P12B className={styles.rowBtnText}>Edit</P12B>
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => setConfirmDeleteSubject(subject)}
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

          {totalPages > 1 && (
            <nav className={styles.paginationBar} aria-label="Subjects pagination">
              <P12 className={styles.rangeText}>
                Page {effectivePage} of {totalPages} ({filteredSubjects.length} subjects)
              </P12>
              <div className={styles.pageButtons}>
                <button
                  type="button"
                  disabled={effectivePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={styles.rowBtn}
                >
                  <P12B className={styles.rowBtnText}>Previous</P12B>
                </button>
                <button
                  type="button"
                  disabled={effectivePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={styles.rowBtn}
                >
                  <P12B className={styles.rowBtnText}>Next</P12B>
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      <SubjectFormModal
        isOpen={Boolean(modalState)}
        mode={modalState?.mode || "create"}
        initialSubject={modalState?.subject || null}
        onSubmit={handleModalSubmit}
        onClose={() => setModalState(null)}
      />

      <AcademicEntityModal
        isOpen={Boolean(inspectSubject)}
        title={inspectSubject?.name || "Subject Details"}
        subtitle="School-scoped curriculum catalog record"
        onClose={() => setInspectSubject(null)}
      >
        {inspectSubject && (
          <dl className={styles.detailList}>
            <div className={styles.detailRow}>
              <dt>
                <P12 className={styles.detailLabel}>Subject Name</P12>
              </dt>
              <dd className={styles.detailDd}>
                <P14B className={styles.detailValue}>{inspectSubject.name}</P14B>
              </dd>
            </div>
            <div className={styles.detailRow}>
              <dt>
                <P12 className={styles.detailLabel}>Subject Code</P12>
              </dt>
              <dd className={styles.detailDd}>
                <P14 className={styles.detailValue}>
                  {inspectSubject.code || "No code assigned"}
                </P14>
              </dd>
            </div>
            <div className={styles.detailRow}>
              <dt>
                <P12 className={styles.detailLabel}>Status</P12>
              </dt>
              <dd className={styles.detailDd}>
                <P14B className={styles.detailValue}>
                  {inspectSubject.is_active !== false ? "Active" : "Inactive"}
                </P14B>
              </dd>
            </div>
          </dl>
        )}
      </AcademicEntityModal>

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteSubject)}
        title={`Delete ${confirmDeleteSubject?.name || "subject"}?`}
        message="Deletion only succeeds if no subject teacher assignments or class subject offerings depend on this subject."
        confirmLabel="Delete Subject"
        confirmVariant="danger"
        isSubmitting={isMutating}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteSubject(null)}
      />
    </div>
  );
}

export default AcademicSubjects;
