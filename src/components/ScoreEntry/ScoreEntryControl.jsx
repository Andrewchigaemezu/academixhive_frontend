import { useState } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import styles from "./ScoreEntryControl.module.css";

function formatTimestamp(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return String(isoString);
  }
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ScoreEntryControl({
  canManageSuspensions = false,
  sessions = [],
  globalStatus = null,
  loadingGlobalStatus = false,
  globalStatusError = "",
  selectedSessionId = "",
  terms = [],
  selectedTermId = "",
  classes = [],
  selectedClassId = "",
  loadingDependents = false,
  classTermStatus = null,
  loadingClassTermStatus = false,
  classTermStatusError = "",
  suspensions = [],
  loadingSuspensions = false,
  suspensionsError = "",
  filterSessionId = "",
  filterTermId = "",
  filterClassId = "",
  filterScope = "",
  filterIsActive = "",
  filterTerms = [],
  filterClasses = [],
  classLabelMap = {},
  termLabelMap = {},
  isMutating = false,
  actionError = "",
  feedback = null,
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onFilterChange,
  onClearFilters,
  onSuspendGlobal,
  onLiftGlobal,
  onSuspendClassTerm,
  onLiftClassTerm,
  onRefreshAll,
}) {
  const [globalReason, setGlobalReason] = useState("");
  const [classTermReason, setClassTermReason] = useState("");
  const [confirmState, setConfirmState] = useState(null);

  if (!canManageSuspensions) {
    return (
      <FormError
        variant="error"
        title="Permission required"
        message="You do not hold manage_score_entry_suspension permission to view or change score entry controls."
      />
    );
  }

  const globalSuspension = globalStatus?.global_suspension || null;
  const isGlobalActive = Boolean(globalSuspension?.is_active);

  const classTermSuspension = classTermStatus?.class_term_suspension || null;
  const isClassTermActive = Boolean(classTermSuspension?.is_active);
  const isClassTermEffectivelyLocked = Boolean(classTermStatus?.is_suspended);

  const selectedTermObj = terms.find(
    (t) => String(t.id) === String(selectedTermId)
  );
  const selectedClassObj = classes.find(
    (c) => String(c.id) === String(selectedClassId)
  );

  async function handleConfirmedAction() {
    if (!confirmState || isMutating) {
      return;
    }

    let ok = false;
    if (confirmState.type === "suspend_global") {
      ok = await onSuspendGlobal?.(globalReason);
      if (ok) {
        setGlobalReason("");
      }
    } else if (confirmState.type === "lift_global") {
      ok = await onLiftGlobal?.();
    } else if (confirmState.type === "suspend_class_term") {
      ok = await onSuspendClassTerm?.({
        school_class_id: Number(selectedClassId),
        academic_term_id: Number(selectedTermId),
        reason: classTermReason,
      });
      if (ok) {
        setClassTermReason("");
      }
    } else if (confirmState.type === "lift_class_term") {
      ok = await onLiftClassTerm?.({
        school_class_id: confirmState.schoolClassId,
        academic_term_id: confirmState.academicTermId,
      });
    }

    if (ok) {
      setConfirmState(null);
    }
  }

  function resolveTargetDisplay(record) {
    if (record.scope === "GLOBAL") {
      return "All Classes & Terms (School-Wide)";
    }
    const clsName = classLabelMap[String(record.school_class_id)] || "Class Record";
    const termName = termLabelMap[String(record.academic_term_id)] || "Term Record";
    return `${clsName} • ${termName}`;
  }

  return (
    <div className={styles.stack}>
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
          title="Score suspension update failed"
          message={actionError}
        />
      )}

      <div className={styles.controlGrid}>
        {/* Global School-Wide Lock Card */}
        <section
          className={styles.card}
          aria-labelledby="global-suspension-heading"
        >
          <div className={styles.cardHeader}>
            <div className={styles.cardCopy}>
              <div className={styles.badgeRow}>
                <span className={styles.scopeBadgeGlobal}>
                  <P12B className={styles.badgeText}>GLOBAL SCOPE</P12B>
                </span>
                <span
                  className={`${styles.statusPill} ${
                    isGlobalActive ? styles.pillLocked : styles.pillOpen
                  }`}
                >
                  <P12B className={styles.badgeText}>
                    {loadingGlobalStatus
                      ? "Checking..."
                      : isGlobalActive
                        ? "Suspended"
                        : "Open"}
                  </P12B>
                </span>
              </div>
              <H4B id="global-suspension-heading" className={styles.cardTitle}>
                School-Wide Score Entry Lock
              </H4B>
              <P14 className={styles.cardSubtitle}>
                Suspends all score creation and edits across every class and
                term in this school.
              </P14>
            </div>
          </div>

          {globalStatusError && <FormError message={globalStatusError} />}

          {isGlobalActive ? (
            <div className={styles.activeLockBox}>
              <P12B className={styles.activeLockTitle}>
                Global Suspension Active
              </P12B>
              <P14 className={styles.activeLockDetail}>
                {globalSuspension?.reason
                  ? `Reason: ${globalSuspension.reason}`
                  : "No suspension reason recorded."}
              </P14>
              <P12 className={styles.activeLockMeta}>
                {`Suspended on ${formatTimestamp(
                  globalSuspension?.suspended_at
                )}`}
              </P12>
              <div className={styles.cardActions}>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isMutating || loadingGlobalStatus}
                  onClick={() =>
                    setConfirmState({
                      type: "lift_global",
                      title: "Lift Global Score Entry Suspension",
                      message:
                        "Are you sure you want to lift the school-wide score entry suspension? Assigned teachers will be able to submit scores unless a class-term suspension or result lock applies.",
                      confirmLabel: "Lift Global Suspension",
                    })
                  }
                  className={styles.actionBtn}
                >
                  Lift Global Suspension
                </Button>
              </div>
            </div>
          ) : (
            <div className={styles.formStack}>
              <div className={styles.field}>
                <label htmlFor="global-suspend-reason" className={styles.label}>
                  <P12B className={styles.labelText}>
                    Suspension Reason (Optional)
                  </P12B>
                </label>
                <textarea
                  id="global-suspend-reason"
                  rows={2}
                  value={globalReason}
                  disabled={isMutating || loadingGlobalStatus}
                  placeholder="e.g., End-of-term score verification freeze"
                  onChange={(e) => setGlobalReason(e.target.value)}
                  className={styles.textarea}
                />
              </div>

              <div className={styles.cardActions}>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isMutating || loadingGlobalStatus}
                  onClick={() =>
                    setConfirmState({
                      type: "suspend_global",
                      title: "Suspend Score Entry School-Wide",
                      message:
                        "Teachers will be blocked from creating or updating scores across all classes and terms until this global suspension is lifted.",
                      confirmLabel: "Suspend All Score Entry",
                    })
                  }
                  className={styles.actionBtn}
                >
                  Suspend All Score Entry
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Class & Term Specific Control Card */}
        <section
          className={styles.card}
          aria-labelledby="class-term-suspension-heading"
        >
          <div className={styles.cardHeader}>
            <div className={styles.cardCopy}>
              <div className={styles.badgeRow}>
                <span className={styles.scopeBadgeClassTerm}>
                  <P12B className={styles.badgeText}>CLASS & TERM SCOPE</P12B>
                </span>
                {selectedClassId && selectedTermId && (
                  <span
                    className={`${styles.statusPill} ${
                      isClassTermEffectivelyLocked
                        ? styles.pillLocked
                        : styles.pillOpen
                    }`}
                  >
                    <P12B className={styles.badgeText}>
                      {loadingClassTermStatus
                        ? "Checking..."
                        : isClassTermActive
                          ? "Class-Term Suspended"
                          : isGlobalActive
                            ? "Locked by Global Rule"
                            : "Open"}
                    </P12B>
                  </span>
                )}
              </div>
              <H4B
                id="class-term-suspension-heading"
                className={styles.cardTitle}
              >
                Class & Term Score Control
              </H4B>
              <P14 className={styles.cardSubtitle}>
                Target a specific class arm and academic term without locking
                the rest of the school.
              </P14>
            </div>
          </div>

          <div className={styles.selectorRow}>
            <div className={styles.field}>
              <label htmlFor="ctrl-session" className={styles.label}>
                <P12B className={styles.labelText}>Session</P12B>
              </label>
              <select
                id="ctrl-session"
                value={selectedSessionId}
                onChange={(e) => onSelectSession?.(e.target.value)}
                className={styles.select}
              >
                <option value="">Select session...</option>
                {sessions.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                    {s.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="ctrl-term" className={styles.label}>
                <P12B className={styles.labelText}>Term</P12B>
              </label>
              <select
                id="ctrl-term"
                value={selectedTermId}
                disabled={loadingDependents || !selectedSessionId}
                onChange={(e) => onSelectTerm?.(e.target.value)}
                className={styles.select}
              >
                <option value="">Select term...</option>
                {terms.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name}
                    {t.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="ctrl-class" className={styles.label}>
                <P12B className={styles.labelText}>Class & Arm</P12B>
              </label>
              <select
                id="ctrl-class"
                value={selectedClassId}
                disabled={loadingDependents || !selectedSessionId}
                onChange={(e) => onSelectClass?.(e.target.value)}
                className={styles.select}
              >
                <option value="">Select class...</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {`${c.level} ${c.arm}`.trim()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {classTermStatusError && <FormError message={classTermStatusError} />}

          {!selectedClassId || !selectedTermId ? (
            <div className={styles.promptBox}>
              <P14 className={styles.promptText}>
                Choose a session, term, and class above to check and manage its
                score entry lock status.
              </P14>
            </div>
          ) : isClassTermActive ? (
            <div className={styles.activeLockBox}>
              <P12B className={styles.activeLockTitle}>
                {`${selectedClassObj?.level || ""} ${
                  selectedClassObj?.arm || ""
                } — ${selectedTermObj?.name || ""} Suspended`}
              </P12B>
              <P14 className={styles.activeLockDetail}>
                {classTermSuspension?.reason
                  ? `Reason: ${classTermSuspension.reason}`
                  : "No suspension reason recorded."}
              </P14>
              <P12 className={styles.activeLockMeta}>
                {`Suspended on ${formatTimestamp(
                  classTermSuspension?.suspended_at
                )}`}
              </P12>
              <div className={styles.cardActions}>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isMutating || loadingClassTermStatus}
                  onClick={() =>
                    setConfirmState({
                      type: "lift_class_term",
                      schoolClassId: Number(selectedClassId),
                      academicTermId: Number(selectedTermId),
                      title: "Lift Class & Term Suspension",
                      message: `Lift the score entry suspension for ${selectedClassObj?.level} ${selectedClassObj?.arm} (${selectedTermObj?.name})?`,
                      confirmLabel: "Lift Class-Term Suspension",
                    })
                  }
                  className={styles.actionBtn}
                >
                  Lift Class-Term Suspension
                </Button>
              </div>
            </div>
          ) : (
            <div className={styles.formStack}>
              <div className={styles.field}>
                <label
                  htmlFor="class-term-suspend-reason"
                  className={styles.label}
                >
                  <P12B className={styles.labelText}>
                    Class-Term Suspension Reason (Optional)
                  </P12B>
                </label>
                <textarea
                  id="class-term-suspend-reason"
                  rows={2}
                  value={classTermReason}
                  disabled={isMutating || loadingClassTermStatus}
                  placeholder="e.g., Moderation review for selected class"
                  onChange={(e) => setClassTermReason(e.target.value)}
                  className={styles.textarea}
                />
              </div>

              <div className={styles.cardActions}>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isMutating || loadingClassTermStatus}
                  onClick={() =>
                    setConfirmState({
                      type: "suspend_class_term",
                      title: "Suspend Class & Term Score Entry",
                      message: `Suspend score entry for ${selectedClassObj?.level} ${selectedClassObj?.arm} during ${selectedTermObj?.name}?`,
                      confirmLabel: "Suspend Class & Term",
                    })
                  }
                  className={styles.actionBtn}
                >
                  Suspend Selected Class & Term
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Suspension History & Audit Table */}
      <section
        className={styles.card}
        aria-labelledby="suspension-history-heading"
      >
        <div className={styles.historyHeaderRow}>
          <div className={styles.cardCopy}>
            <H4B id="suspension-history-heading" className={styles.cardTitle}>
              Score Entry Suspension History
            </H4B>
            <P14 className={styles.cardSubtitle}>
              Active and lifted global or class-term score entry suspensions for
              this school.
            </P14>
          </div>

          <Button
            type="button"
            variant="secondary"
            isLoading={loadingSuspensions}
            loadingText="Refreshing..."
            onClick={onRefreshAll}
            className={styles.refreshBtn}
          >
            Refresh List
          </Button>
        </div>

        <div className={styles.filterGrid}>
          <div className={styles.field}>
            <label htmlFor="filter-susp-session" className={styles.label}>
              <P12B className={styles.labelText}>Session</P12B>
            </label>
            <select
              id="filter-susp-session"
              value={filterSessionId}
              onChange={(e) =>
                onFilterChange?.("academicSessionId", e.target.value)
              }
              className={styles.select}
            >
              <option value="">All sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="filter-susp-term" className={styles.label}>
              <P12B className={styles.labelText}>Term</P12B>
            </label>
            <select
              id="filter-susp-term"
              value={filterTermId}
              onChange={(e) =>
                onFilterChange?.("academicTermId", e.target.value)
              }
              className={styles.select}
            >
              <option value="">All terms</option>
              {filterTerms.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="filter-susp-class" className={styles.label}>
              <P12B className={styles.labelText}>Class</P12B>
            </label>
            <select
              id="filter-susp-class"
              value={filterClassId}
              onChange={(e) =>
                onFilterChange?.("schoolClassId", e.target.value)
              }
              className={styles.select}
            >
              <option value="">All classes</option>
              {filterClasses.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {`${c.level} ${c.arm}`.trim()}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="filter-susp-scope" className={styles.label}>
              <P12B className={styles.labelText}>Scope</P12B>
            </label>
            <select
              id="filter-susp-scope"
              value={filterScope}
              onChange={(e) => onFilterChange?.("scope", e.target.value)}
              className={styles.select}
            >
              <option value="">All scopes</option>
              <option value="GLOBAL">GLOBAL</option>
              <option value="CLASS_TERM">CLASS_TERM</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="filter-susp-active" className={styles.label}>
              <P12B className={styles.labelText}>Status</P12B>
            </label>
            <select
              id="filter-susp-active"
              value={filterIsActive}
              onChange={(e) => onFilterChange?.("isActive", e.target.value)}
              className={styles.select}
            >
              <option value="">All statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Lifted Only</option>
            </select>
          </div>

          <div className={styles.clearFilterCell}>
            <Button
              type="button"
              variant="secondary"
              onClick={onClearFilters}
              className={styles.clearFilterBtn}
            >
              Reset Filters
            </Button>
          </div>
        </div>

        {suspensionsError ? (
          <FormError message={suspensionsError} />
        ) : loadingSuspensions ? (
          <div className={styles.skeletonList} aria-label="Loading suspensions">
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </div>
        ) : suspensions.length === 0 ? (
          <div className={styles.emptyBox}>
            <P14B className={styles.emptyTitle}>
              No suspension records matched your filters
            </P14B>
            <P14 className={styles.emptyBody}>
              Score entry suspension events created or lifted for this school
              will appear here.
            </P14>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Scope</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Target</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Status</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Reason</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Suspended At</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Lifted At</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Actions</P12B>
                  </th>
                </tr>
              </thead>
              <tbody>
                {suspensions.map((record) => (
                  <tr key={record.id} className={styles.row}>
                    <td>
                      <span
                        className={
                          record.scope === "GLOBAL"
                            ? styles.scopeBadgeGlobal
                            : styles.scopeBadgeClassTerm
                        }
                      >
                        <P12B className={styles.badgeText}>{record.scope}</P12B>
                      </span>
                    </td>
                    <td>
                      <P14B className={styles.targetText}>
                        {resolveTargetDisplay(record)}
                      </P14B>
                    </td>
                    <td>
                      <span
                        className={`${styles.statusPill} ${
                          record.is_active ? styles.pillLocked : styles.pillOpen
                        }`}
                      >
                        <P12B className={styles.badgeText}>
                          {record.is_active ? "Active" : "Lifted"}
                        </P12B>
                      </span>
                    </td>
                    <td>
                      <P12 className={styles.reasonCell}>
                        {record.reason || "—"}
                      </P12>
                    </td>
                    <td>
                      <P12 className={styles.timestamp}>
                        {formatTimestamp(record.suspended_at)}
                      </P12>
                    </td>
                    <td>
                      <P12 className={styles.timestamp}>
                        {formatTimestamp(record.lifted_at)}
                      </P12>
                    </td>
                    <td>
                      {record.is_active ? (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            setConfirmState(
                              record.scope === "GLOBAL"
                                ? {
                                    type: "lift_global",
                                    title: "Lift Global Suspension",
                                    message:
                                      "Lift the active school-wide score entry suspension?",
                                    confirmLabel: "Lift Global Suspension",
                                  }
                                : {
                                    type: "lift_class_term",
                                    schoolClassId: record.school_class_id,
                                    academicTermId: record.academic_term_id,
                                    title: "Lift Class & Term Suspension",
                                    message: `Lift the active suspension for ${resolveTargetDisplay(
                                      record
                                    )}?`,
                                    confirmLabel: "Lift Suspension",
                                  }
                            )
                          }
                          className={styles.liftRowBtn}
                        >
                          <P12B className={styles.liftRowBtnText}>Lift</P12B>
                        </button>
                      ) : (
                        <P12 className={styles.mutedDash}>—</P12>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || "Confirm"}
        message={confirmState?.message || ""}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        isSubmitting={isMutating}
        onConfirm={handleConfirmedAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

export default ScoreEntryControl;
