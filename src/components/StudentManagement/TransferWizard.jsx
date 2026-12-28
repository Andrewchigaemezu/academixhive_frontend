import { useMemo, useState } from "react";
import {
  formatStudentFullName,
  isResultComputationLockError,
} from "../../api/studentsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import StudentStatusBadge from "./StudentStatusBadge";
import TransferConfirmationDialog from "./TransferConfirmationDialog";
import styles from "./TransferWizard.module.css";

function TransferWizard({
  sessions = [],
  sourceTerms = [],
  sourceClasses = [],
  sourceSessionId = "",
  sourceTermId = "",
  sourceClassId = "",
  sourceStudents = [],
  loadingSourceOptions = false,
  loadingSourceStudents = false,
  sourceError = "",
  destTerms = [],
  destClasses = [],
  destSessionId = "",
  destTermId = "",
  destClassId = "",
  loadingDestOptions = false,
  isSubmitting = false,
  transferError = "",
  scoreConfirmationPrompt = "",
  transferResult = null,
  onSourceSessionChange,
  onSourceTermChange,
  onSourceClassChange,
  onDestSessionChange,
  onDestTermChange,
  onDestClassChange,
  onExecuteTransfer,
  onDismissScoreWarning,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [validationError, setValidationError] = useState("");

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeSourceStudents = useMemo(
    () => (Array.isArray(sourceStudents) ? sourceStudents : []),
    [sourceStudents]
  );

  const availableIdSet = useMemo(
    () => new Set(safeSourceStudents.map((s) => s.id)),
    [safeSourceStudents]
  );

  const effectiveSelectedIds = useMemo(
    () => selectedIds.filter((id) => availableIdSet.has(id)),
    [selectedIds, availableIdSet]
  );

  const selectedStudentsList = useMemo(() => {
    const idSet = new Set(effectiveSelectedIds);
    return safeSourceStudents.filter((s) => idSet.has(s.id));
  }, [safeSourceStudents, effectiveSelectedIds]);

  const sourceSession = safeSessions.find(
    (s) => String(s.id) === String(sourceSessionId)
  );
  const sourceTerm = sourceTerms.find(
    (t) => String(t.id) === String(sourceTermId)
  );
  const sourceClass = sourceClasses.find(
    (c) => String(c.id) === String(sourceClassId)
  );

  const destSession = safeSessions.find(
    (s) => String(s.id) === String(destSessionId)
  );
  const destTerm = destTerms.find((t) => String(t.id) === String(destTermId));
  const destClass = destClasses.find((c) => String(c.id) === String(destClassId));

  const isSameTermMovement =
    sourceSessionId &&
    destSessionId &&
    sourceTermId &&
    destTermId &&
    String(sourceSessionId) === String(destSessionId) &&
    String(sourceTermId) === String(destTermId);

  const isSameClass =
    isSameTermMovement &&
    sourceClassId &&
    destClassId &&
    String(sourceClassId) === String(destClassId);

  function handleToggleSelect(studentId) {
    setValidationError("");
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  }

  function handleSelectAll() {
    setValidationError("");
    setSelectedIds(safeSourceStudents.map((s) => s.id));
  }

  function handleClearSelection() {
    setSelectedIds([]);
  }

  function handleOpenReview() {
    if (!sourceSessionId || !sourceTermId || !sourceClassId) {
      setValidationError("Complete the source session, term, and class first.");
      return;
    }
    if (effectiveSelectedIds.length === 0) {
      setValidationError("Select at least one eligible student to transfer.");
      return;
    }
    if (!destSessionId || !destTermId || !destClassId) {
      setValidationError(
        "Complete the destination session, term, and class first."
      );
      return;
    }
    if (isSameClass) {
      setValidationError(
        "Source and destination classes must be different when transferring within the same term."
      );
      return;
    }

    setValidationError("");
    setReviewOpen(true);
  }

  async function handleConfirmTransfer(confirmScoreDeletion = false) {
    const result = await onExecuteTransfer({
      source: {
        academic_session_id: Number(sourceSessionId),
        academic_term_id: Number(sourceTermId),
        school_class_id: Number(sourceClassId),
      },
      destination: {
        academic_session_id: Number(destSessionId),
        academic_term_id: Number(destTermId),
        school_class_id: Number(destClassId),
      },
      student_ids: effectiveSelectedIds,
      confirm_score_deletion: confirmScoreDeletion,
    });

    if (result?.status === "success") {
      setReviewOpen(false);
      setSelectedIds([]);
    } else if (result?.status === "error") {
      setReviewOpen(false);
    }
  }

  const sourceSummaryText = [
    sourceSession?.name || "—",
    sourceTerm ? `Term ${sourceTerm.term_number} (${sourceTerm.name})` : "—",
    sourceClass ? `${sourceClass.level} ${sourceClass.arm}` : "—",
  ].join(" • ");

  const destinationSummaryText = [
    destSession?.name || "—",
    destTerm ? `Term ${destTerm.term_number} (${destTerm.name})` : "—",
    destClass ? `${destClass.level} ${destClass.arm}` : "—",
  ].join(" • ");

  const isDialogOpen = reviewOpen || Boolean(scoreConfirmationPrompt);
  const dialogMode = scoreConfirmationPrompt ? "score-warning" : "review";

  const isComputationBlocked = isResultComputationLockError(transferError);

  return (
    <div className={styles.container}>
      {(validationError || transferError) && (
        <FormError
          variant="error"
          title={
            isComputationBlocked
              ? "Transfer blocked by active result computation"
              : "Unable to complete transfer"
          }
          message={
            isComputationBlocked
              ? `${transferError} Resolve or unlock the active ResultComputationRun before attempting this transfer again.`
              : validationError || transferError
          }
        />
      )}

      {transferResult && (
        <section
          className={styles.resultCard}
          aria-label="Completed transfer summary"
          role="status"
        >
          <div className={styles.resultHeader}>
            <H4B className={styles.resultTitle}>
              Transfer Completed ({transferResult.students_processed} student
              {transferResult.students_processed === 1 ? "" : "s"} processed)
            </H4B>
            <P12 className={styles.resultSubtitle}>
              {sourceSummaryText} → {destinationSummaryText}
            </P12>
          </div>

          {Array.isArray(transferResult.affected_students) &&
            transferResult.affected_students.length > 0 && (
              <P12 className={styles.resultNote}>
                Processed {transferResult.affected_students.length} placement
                record(s) atomically.
              </P12>
            )}
        </section>
      )}

      <div className={styles.placementsGrid}>
        <section
          className={styles.card}
          aria-labelledby="transfer-source-heading"
        >
          <div className={styles.cardHeader}>
            <H4B id="transfer-source-heading" className={styles.cardTitle}>
              Step 1: Source Placement
            </H4B>
            <P12 className={styles.cardHint}>
              Select the session, term, and class to load currently placed
              active students.
            </P12>
          </div>

          <div className={styles.fieldStack}>
            <div className={styles.field}>
              <label htmlFor="tx-src-session" className={styles.label}>
                <P12B className={styles.labelText}>Source Session</P12B>
              </label>
              <select
                id="tx-src-session"
                value={sourceSessionId}
                disabled={safeSessions.length === 0}
                onChange={(e) => {
                  setSelectedIds([]);
                  onSourceSessionChange(e.target.value);
                }}
                className={styles.select}
              >
                <option value="">Select source session...</option>
                {safeSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="tx-src-term" className={styles.label}>
                <P12B className={styles.labelText}>Source Term</P12B>
              </label>
              <select
                id="tx-src-term"
                value={sourceTermId}
                disabled={
                  !sourceSessionId ||
                  loadingSourceOptions ||
                  sourceTerms.length === 0
                }
                onChange={(e) => {
                  setSelectedIds([]);
                  onSourceTermChange(e.target.value);
                }}
                className={styles.select}
              >
                <option value="">
                  {loadingSourceOptions
                    ? "Loading terms..."
                    : "Select source term..."}
                </option>
                {sourceTerms.map((t) => (
                  <option key={t.id} value={t.id}>
                    Term {t.term_number} — {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="tx-src-class" className={styles.label}>
                <P12B className={styles.labelText}>Source Class & Arm</P12B>
              </label>
              <select
                id="tx-src-class"
                value={sourceClassId}
                disabled={
                  !sourceSessionId ||
                  loadingSourceOptions ||
                  sourceClasses.length === 0
                }
                onChange={(e) => {
                  setSelectedIds([]);
                  onSourceClassChange(e.target.value);
                }}
                className={styles.select}
              >
                <option value="">
                  {loadingSourceOptions
                    ? "Loading classes..."
                    : "Select source class..."}
                </option>
                {sourceClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.level} {c.arm}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section
          className={styles.card}
          aria-labelledby="transfer-dest-heading"
        >
          <div className={styles.cardHeader}>
            <H4B id="transfer-dest-heading" className={styles.cardTitle}>
              Step 3: Destination Placement
            </H4B>
            <P12 className={styles.cardHint}>
              {isSameTermMovement
                ? "Same-term class transfer: replaces the active placement for this term and removes existing term scores if confirmed."
                : "Promotion / new-term placement: preserves prior term scores and creates placement in the destination term/session."}
            </P12>
          </div>

          <div className={styles.fieldStack}>
            <div className={styles.field}>
              <label htmlFor="tx-dst-session" className={styles.label}>
                <P12B className={styles.labelText}>Destination Session</P12B>
              </label>
              <select
                id="tx-dst-session"
                value={destSessionId}
                disabled={safeSessions.length === 0}
                onChange={(e) => onDestSessionChange(e.target.value)}
                className={styles.select}
              >
                <option value="">Select destination session...</option>
                {safeSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="tx-dst-term" className={styles.label}>
                <P12B className={styles.labelText}>Destination Term</P12B>
              </label>
              <select
                id="tx-dst-term"
                value={destTermId}
                disabled={
                  !destSessionId || loadingDestOptions || destTerms.length === 0
                }
                onChange={(e) => onDestTermChange(e.target.value)}
                className={styles.select}
              >
                <option value="">
                  {loadingDestOptions
                    ? "Loading terms..."
                    : "Select destination term..."}
                </option>
                {destTerms.map((t) => (
                  <option key={t.id} value={t.id}>
                    Term {t.term_number} — {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="tx-dst-class" className={styles.label}>
                <P12B className={styles.labelText}>Destination Class & Arm</P12B>
              </label>
              <select
                id="tx-dst-class"
                value={destClassId}
                disabled={
                  !destSessionId ||
                  loadingDestOptions ||
                  destClasses.length === 0
                }
                onChange={(e) => onDestClassChange(e.target.value)}
                className={styles.select}
              >
                <option value="">
                  {loadingDestOptions
                    ? "Loading classes..."
                    : "Select destination class..."}
                </option>
                {destClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.level} {c.arm}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      </div>

      <section
        className={styles.studentsCard}
        aria-labelledby="transfer-students-heading"
      >
        <div className={styles.studentsHeader}>
          <div>
            <H4B id="transfer-students-heading" className={styles.cardTitle}>
              Step 2: Select Eligible Active Students (
              {effectiveSelectedIds.length} selected)
            </H4B>
            <P12 className={styles.cardHint}>
              {sourceSessionId && sourceTermId && sourceClassId
                ? `Loaded from ${sourceSummaryText}.`
                : "Select source session, term, and class above to load eligible students."}
            </P12>
          </div>

          <div className={styles.selectionActions}>
            <Button
              type="button"
              variant="secondary"
              disabled={safeSourceStudents.length === 0}
              onClick={handleSelectAll}
              className={styles.smallBtn}
            >
              Select All ({safeSourceStudents.length})
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={effectiveSelectedIds.length === 0}
              onClick={handleClearSelection}
              className={styles.smallBtn}
            >
              Clear Selection
            </Button>
          </div>
        </div>

        {sourceError ? (
          <div className={styles.paddedBox}>
            <FormError variant="error" message={sourceError} />
          </div>
        ) : loadingSourceStudents ? (
          <div className={styles.skeletonStack}>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </div>
        ) : !sourceSessionId || !sourceTermId || !sourceClassId ? (
          <div className={styles.emptyBox}>
            <P14B className={styles.emptyTitle}>Source placement required</P14B>
            <P14 className={styles.emptyBody}>
              Choose a source session, term, and class in Step 1 to list students
              eligible for transfer or promotion.
            </P14>
          </div>
        ) : safeSourceStudents.length === 0 ? (
          <div className={styles.emptyBox}>
            <P14B className={styles.emptyTitle}>
              No active students in source placement
            </P14B>
            <P14 className={styles.emptyBody}>
              There are currently no active students placed in{" "}
              {sourceSummaryText}.
            </P14>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={styles.checkCol}>
                    <span className={styles.srOnly}>Select</span>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Reg. Number</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Student Name</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Gender</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Status</P12B>
                  </th>
                </tr>
              </thead>
              <tbody>
                {safeSourceStudents.map((student) => {
                  const fullName = formatStudentFullName(student);
                  const checked = effectiveSelectedIds.includes(student.id);

                  return (
                    <tr key={student.id} className={styles.row}>
                      <td className={styles.checkCol}>
                        <input
                          type="checkbox"
                          checked={checked}
                          aria-label={`Select ${fullName}`}
                          onChange={() => handleToggleSelect(student.id)}
                          className={styles.checkbox}
                        />
                      </td>
                      <td>
                        <P14 className={styles.regText}>
                          {student.registration_number}
                        </P14>
                      </td>
                      <td>
                        <P14B className={styles.nameText}>{fullName}</P14B>
                      </td>
                      <td>
                        <P14 className={styles.cellText}>
                          {student.gender || "—"}
                        </P14>
                      </td>
                      <td>
                        <StudentStatusBadge
                          isActive={student.is_active !== false}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.footerBar}>
          <P12 className={styles.summaryMeta}>
            {effectiveSelectedIds.length} student(s) ready • Destination:{" "}
            {destinationSummaryText}
          </P12>
          <Button
            type="button"
            variant="primary"
            disabled={isSubmitting || effectiveSelectedIds.length === 0}
            onClick={handleOpenReview}
            className={styles.reviewBtn}
          >
            Review Transfer & Promote
          </Button>
        </div>
      </section>

      <TransferConfirmationDialog
        isOpen={isDialogOpen}
        mode={dialogMode}
        sourceSummary={sourceSummaryText}
        destinationSummary={destinationSummaryText}
        selectedStudents={selectedStudentsList}
        backendWarningMessage={scoreConfirmationPrompt}
        isSubmitting={isSubmitting}
        onConfirmTransfer={() => handleConfirmTransfer(false)}
        onConfirmScoreDeletion={() => handleConfirmTransfer(true)}
        onCancel={() => {
          if (!isSubmitting) {
            setReviewOpen(false);
            if (scoreConfirmationPrompt && typeof onDismissScoreWarning === "function") {
              onDismissScoreWarning();
            }
          }
        }}
      />
    </div>
  );
}

export default TransferWizard;
