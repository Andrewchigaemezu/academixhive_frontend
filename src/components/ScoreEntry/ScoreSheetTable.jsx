import { useMemo, useState } from "react";
import {
  buildScoreComponentRules,
  validateStudentScoreRow,
} from "../../api/scoreEntryApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ScoreSheetTable.module.css";

function formatStudentName(student) {
  if (!student) {
    return "Unknown Student";
  }
  return [student.surname, student.first_name, student.other_name]
    .filter(Boolean)
    .join(" ");
}

function buildInitialDrafts(rows) {
  const drafts = {};
  for (const row of rows) {
    const studentId = row?.student?.id;
    if (!studentId) {
      continue;
    }
    const score = row.score;
    drafts[String(studentId)] = {
      ca_score: score ? String(score.ca_score) : "",
      exam_score: score ? String(score.exam_score) : "",
    };
  }
  return drafts;
}

function isRowDirty(savedScore, draft) {
  const ca = String(draft?.ca_score ?? "").trim();
  const exam = String(draft?.exam_score ?? "").trim();

  if (!savedScore) {
    return Boolean(ca || exam);
  }

  return (
    ca !== String(savedScore.ca_score) ||
    exam !== String(savedScore.exam_score)
  );
}

function ScoreSheetTable({
  selectedContext = null,
  assessmentWeights = null,
  students = [],
  isLoading = false,
  isRefreshing = false,
  sheetError = "",
  canEnterScores = false,
  isSchoolAdmin = false,
  canViewScoreHistory = false,
  suspensionCheckLoading = false,
  suspensionCheckError = "",
  suspensionStatus = null,
  isSaving = false,
  saveError = "",
  saveFeedback = null,
  onReloadSheet,
  onRetrySuspensionCheck,
  onSaveScores,
  onInspectHistory,
}) {
  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
  );

  const componentRules = useMemo(
    () => buildScoreComponentRules(assessmentWeights),
    [assessmentWeights]
  );
  const caMax = componentRules.ca_score.max;
  const examMax = componentRules.exam_score.max;
  const totalMax = componentRules.total_weight;

  const [drafts, setDrafts] = useState(() => buildInitialDrafts(safeStudents));
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const isSuspended = Boolean(suspensionStatus?.is_suspended);
  const suspensionUnverified =
    !suspensionCheckLoading && (Boolean(suspensionCheckError) || !suspensionStatus);

  const canEditInputs =
    canEnterScores &&
    !isSuspended &&
    !suspensionCheckLoading &&
    !suspensionUnverified &&
    !isLoading;

  const evaluatedRows = useMemo(() => {
    return safeStudents.map((entry, index) => {
      const student = entry.student;
      const savedScore = entry.score || null;
      const key = String(student?.id ?? index);
      const draft = drafts[key] || {
        ca_score: savedScore ? String(savedScore.ca_score) : "",
        exam_score: savedScore ? String(savedScore.exam_score) : "",
      };

      const dirty = isRowDirty(savedScore, draft);
      const validation = validateStudentScoreRow(draft, componentRules);

      let rowErrors = validation.errors;
      let isRowValid = validation.isValid;
      if (savedScore && validation.isEmpty) {
        isRowValid = false;
        rowErrors = {
          ca_score: "Saved score cannot be cleared to blank.",
          exam_score: "",
        };
      }

      return {
        rowNumber: index + 1,
        key,
        student,
        savedScore,
        draft,
        dirty,
        validation,
        rowErrors,
        isRowValid,
      };
    });
  }, [safeStudents, drafts, componentRules]);

  const dirtyRows = useMemo(
    () => evaluatedRows.filter((r) => r.dirty),
    [evaluatedRows]
  );

  const invalidDirtyRows = useMemo(
    () => dirtyRows.filter((r) => !r.isRowValid),
    [dirtyRows]
  );

  const scoredCount = useMemo(
    () => evaluatedRows.filter((r) => Boolean(r.savedScore)).length,
    [evaluatedRows]
  );

  function handleFieldChange(studentKey, field, value) {
    setDrafts((prev) => ({
      ...prev,
      [studentKey]: {
        ...(prev[studentKey] || { ca_score: "", exam_score: "" }),
        [field]: value,
      },
    }));
  }

  function handleResetDrafts() {
    setSubmitAttempted(false);
    setDrafts(buildInitialDrafts(safeStudents));
  }

  async function handleSaveClick() {
    if (!canEditInputs || isSaving) {
      return;
    }
    setSubmitAttempted(true);

    if (dirtyRows.length === 0 || invalidDirtyRows.length > 0) {
      return;
    }

    await onSaveScores?.(
      dirtyRows.map((row) => ({
        student_id: row.student.id,
        savedScore: row.savedScore,
        values: row.validation.values,
      }))
    );
  }

  if (!selectedContext?.classSubjectOfferingId) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Choose a Class & Subject</H4B>
        <P14 className={styles.emptyBody}>
          Select an academic session, term, class, and subject offering above to
          load the enrolled student score sheet.
        </P14>
      </section>
    );
  }

  return (
    <section className={styles.card} aria-labelledby="score-sheet-heading">
      <div className={styles.headerRow}>
        <div className={styles.headerCopy}>
          <div className={styles.badges}>
            <span className={styles.subjectBadge}>
              <P12B className={styles.subjectBadgeText}>
                {selectedContext.subjectName}
                {selectedContext.subjectCode
                  ? ` (${selectedContext.subjectCode})`
                  : ""}
              </P12B>
            </span>
            <span className={styles.metaBadge}>
              <P12B className={styles.metaBadgeText}>
                {selectedContext.className}
              </P12B>
            </span>
            <span className={styles.metaBadge}>
              <P12B className={styles.metaBadgeText}>
                {selectedContext.sessionName} • {selectedContext.termName}
              </P12B>
            </span>
            <span
              className={styles.metaBadge}
              title={
                assessmentWeights?.weight_source === "school"
                  ? "School-configured assessment split"
                  : "System default assessment split"
              }
            >
              <P12B className={styles.metaBadgeText}>
                {`CA ${caMax}% | Exam ${examMax}%`}
              </P12B>
            </span>
            {!canEnterScores && (
              <span className={styles.readOnlyBadge}>
                <P12B className={styles.readOnlyBadgeText}>Read-Only</P12B>
              </span>
            )}
          </div>

          <H4B id="score-sheet-heading" className={styles.title}>
            Class Subject Score Sheet
          </H4B>
          <P14 className={styles.subtitle}>
            {`${safeStudents.length} student(s) listed • ${scoredCount} scored • ${dirtyRows.length} unsaved edit(s)`}
          </P14>
        </div>

        <div className={styles.headerActions}>
          <Button
            type="button"
            variant="secondary"
            isLoading={isRefreshing}
            loadingText="Reloading..."
            disabled={isLoading || isSaving}
            onClick={onReloadSheet}
            className={styles.actionBtn}
          >
            Reload Sheet
          </Button>
        </div>
      </div>

      {isSchoolAdmin && !canEnterScores && (
        <div className={styles.infoBanner} role="status">
          <P12B className={styles.infoTitle}>Read-Only Inspection Mode</P12B>
          <P12 className={styles.infoBody}>
            Principals and ICT Administrators can inspect score sheets and
            audit history. Score submission is restricted to assigned Subject
            Teachers holding the enter_scores permission.
          </P12>
        </div>
      )}

      {canEnterScores && suspensionCheckLoading && (
        <div className={styles.infoBanner} role="status">
          <P12B className={styles.infoTitle}>
            Verifying score entry lock status...
          </P12B>
          <P12 className={styles.infoBody}>
            Score inputs remain temporarily locked until global and class-term
            suspension status is confirmed.
          </P12>
        </div>
      )}

      {canEnterScores && !suspensionCheckLoading && suspensionCheckError && (
        <div className={styles.lockBanner} role="alert">
          <div className={styles.lockBannerCopy}>
            <P12B className={styles.lockBannerTitle}>
              Score Entry Locked — Suspension Status Unverified
            </P12B>
            <P12 className={styles.lockBannerBody}>
              {`${suspensionCheckError} Score editing and submission are disabled until suspension status can be verified.`}
            </P12>
          </div>
          {typeof onRetrySuspensionCheck === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetrySuspensionCheck}
              className={styles.retryLockBtn}
            >
              Retry Status Check
            </Button>
          )}
        </div>
      )}

      {!suspensionCheckLoading && !suspensionCheckError && isSuspended && (
        <div className={styles.lockBanner} role="alert">
          <div className={styles.lockBannerCopy}>
            <P12B className={styles.lockBannerTitle}>
              {suspensionStatus?.scope === "GLOBAL"
                ? "Score Entry Suspended School-Wide"
                : "Score Entry Suspended for This Class & Term"}
            </P12B>
            <P12 className={styles.lockBannerBody}>
              {suspensionStatus?.active_suspension?.reason
                ? `Reason: ${suspensionStatus.active_suspension.reason}`
                : "An active score entry suspension blocks creating or editing scores for this class and term."}
            </P12>
          </div>
        </div>
      )}

      {saveFeedback?.message && (
        <FormError
          variant={saveFeedback.variant || "success"}
          title={saveFeedback.title}
          message={saveFeedback.message}
        />
      )}

      {saveError && (
        <FormError
          variant="error"
          title="Could not save scores"
          message={saveError}
        />
      )}

      {submitAttempted && invalidDirtyRows.length > 0 && (
        <FormError
          variant="error"
          title="Fix highlighted score entries before saving"
          message={`${invalidDirtyRows.length} modified row(s) contain incomplete or out-of-range integer values. CA must be 0–${caMax} and Exam 0–${examMax} (combined maximum ${totalMax}).`}
        />
      )}

      {sheetError ? (
        <FormError
          variant="error"
          title="Unable to load score sheet"
          message={sheetError}
        />
      ) : isLoading ? (
        <div className={styles.skeletonList} aria-label="Loading score sheet">
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
        </div>
      ) : safeStudents.length === 0 ? (
        <div className={styles.emptySheet}>
          <P14B className={styles.emptyTitle}>
            No students enrolled for this class & term
          </P14B>
          <P14 className={styles.emptyBody}>
            No student placements matched this class subject offering.
          </P14>
        </div>
      ) : (
        <>
          {canEnterScores && (
            <div className={styles.rulesBar}>
              <P12 className={styles.rulesText}>
                {`Whole integers only: CA (0–${caMax}), Exam (0–${examMax}). Total auto-calculates out of ${totalMax}. Unchanged rows are skipped during save.`}
              </P12>
              <div className={styles.saveActions}>
                {dirtyRows.length > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isSaving}
                    onClick={handleResetDrafts}
                    className={styles.actionBtn}
                  >
                    Reset Edits
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isSaving}
                  loadingText="Saving scores..."
                  disabled={
                    !canEditInputs ||
                    dirtyRows.length === 0 ||
                    invalidDirtyRows.length > 0
                  }
                  onClick={handleSaveClick}
                  className={styles.saveBtn}
                >
                  {dirtyRows.length > 0
                    ? `Save Changes (${dirtyRows.length})`
                    : "No Unsaved Changes"}
                </Button>
              </div>
            </div>
          )}

          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" title="Serial Number">
                    <P12B className={styles.thLabel}>S/N</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Student</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>{`CA (0–${caMax})`}</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>{`Exam (0–${examMax})`}</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>{`Total (${totalMax})`}</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Entry State</P12B>
                  </th>
                  {canViewScoreHistory && (
                    <th scope="col">
                      <P12B className={styles.thLabel}>History</P12B>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {evaluatedRows.map((row) => {
                  const showRowErrors =
                    row.dirty && (!row.isRowValid || submitAttempted);
                  const rowStatusLabel = !row.isRowValid && row.dirty
                    ? "Invalid"
                    : row.dirty && row.savedScore
                      ? "Modified"
                      : row.dirty
                        ? "Pending Save"
                        : row.savedScore
                          ? "Saved"
                          : "Unscored";

                  const rowStatusClass = !row.isRowValid && row.dirty
                    ? styles.statusError
                    : row.dirty
                      ? styles.statusPending
                      : row.savedScore
                        ? styles.statusSaved
                        : styles.statusEmpty;

                  const totalText =
                    row.validation.isValid && row.validation.total !== null
                      ? String(row.validation.total)
                      : row.savedScore && !row.dirty
                        ? String(row.savedScore.total)
                        : "—";

                  return (
                    <tr
                      key={row.key}
                      className={`${styles.row} ${
                        row.dirty ? styles.dirtyRow : ""
                      }`}
                    >
                      <td>
                        <P12B className={styles.orderCell}>{row.rowNumber}</P12B>
                      </td>
                      <td>
                        <div className={styles.studentCell}>
                          <P14B className={styles.studentName}>
                            {formatStudentName(row.student)}
                          </P14B>
                          <div className={styles.studentMetaRow}>
                            <P12 className={styles.regNo}>
                              {row.student?.registration_number || "No Reg No."}
                            </P12>
                            {row.student?.is_active === false && (
                              <span className={styles.inactiveTag}>
                                <P12B className={styles.inactiveTagText}>
                                  Inactive
                                </P12B>
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className={styles.scoreInputWrap}>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`${formatStudentName(
                              row.student
                            )} CA score`}
                            value={row.draft.ca_score}
                            disabled={!canEditInputs || isSaving}
                            placeholder={`0–${caMax}`}
                            onChange={(e) =>
                              handleFieldChange(row.key, "ca_score", e.target.value)
                            }
                            className={`${styles.scoreInput} ${
                              showRowErrors && row.rowErrors.ca_score
                                ? styles.scoreInputError
                                : ""
                            }`}
                          />
                          {showRowErrors && row.rowErrors.ca_score && (
                            <P12 className={styles.cellError}>
                              {row.rowErrors.ca_score}
                            </P12>
                          )}
                        </div>
                      </td>

                      <td>
                        <div className={styles.scoreInputWrap}>
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`${formatStudentName(
                              row.student
                            )} Exam score`}
                            value={row.draft.exam_score}
                            disabled={!canEditInputs || isSaving}
                            placeholder={`0–${examMax}`}
                            onChange={(e) =>
                              handleFieldChange(
                                row.key,
                                "exam_score",
                                e.target.value
                              )
                            }
                            className={`${styles.scoreInput} ${
                              showRowErrors && row.rowErrors.exam_score
                                ? styles.scoreInputError
                                : ""
                            }`}
                          />
                          {showRowErrors && row.rowErrors.exam_score && (
                            <P12 className={styles.cellError}>
                              {row.rowErrors.exam_score}
                            </P12>
                          )}
                        </div>
                      </td>

                      <td>
                        <P14B className={styles.totalCell}>{totalText}</P14B>
                      </td>

                      <td>
                        <span className={`${styles.statusBadge} ${rowStatusClass}`}>
                          <P12B className={styles.statusBadgeText}>
                            {rowStatusLabel}
                          </P12B>
                        </span>
                      </td>

                      {canViewScoreHistory && (
                        <td>
                          {row.savedScore?.id ? (
                            <button
                              type="button"
                              onClick={() =>
                                onInspectHistory?.({
                                  scoreId: row.savedScore.id,
                                  studentName: formatStudentName(row.student),
                                  registrationNumber:
                                    row.student?.registration_number || "",
                                  subjectName: selectedContext.subjectName,
                                })
                              }
                              className={styles.historyBtn}
                            >
                              <P12B className={styles.historyBtnText}>
                                Audit History
                              </P12B>
                            </button>
                          ) : (
                            <P12 className={styles.noHistoryText}>—</P12>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

export default ScoreSheetTable;
