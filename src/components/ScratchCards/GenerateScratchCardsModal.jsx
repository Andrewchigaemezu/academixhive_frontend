import { useEffect, useId, useMemo, useState } from "react";
import { getAcademicClasses, getAcademicTerms } from "../../api/academicSetupApi";
import { normalizeApiError } from "../../api/apiClient";
import {
  formatScratchCardSerial,
  MAX_SCRATCH_CARD_GENERATION_BATCH,
} from "../../api/scratchCardsApi";
import { listStudents } from "../../api/studentsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./GenerateScratchCardsModal.module.css";

const GENERATION_MODES = [
  {
    key: "school",
    label: "Whole School",
    description:
      "Generate cards for all eligible students across the selected school, session, and term. Automatically skips students who already hold an ACTIVE card in that exact term.",
  },
  {
    key: "roster",
    label: "Class Roster",
    description:
      "Generate cards for all eligible students placed in one specific class for the selected session and term.",
  },
  {
    key: "bulk",
    label: "Bulk Students",
    description:
      "Select specific students in the selected session and term to generate cards in one atomic batch.",
  },
  {
    key: "single",
    label: "Single Student",
    description:
      "Generate one reusable scratch card for an individual student in the selected session and term.",
  },
];

function resolveStudentName(student) {
  if (!student) {
    return "";
  }
  if (typeof student.full_name === "string" && student.full_name.trim()) {
    return student.full_name.trim();
  }
  return [student.surname, student.first_name, student.other_name]
    .filter((p) => typeof p === "string" && p.trim())
    .map((p) => p.trim())
    .join(" ");
}

function GenerateScratchCardsModal({
  isOpen = false,
  schoolId = null,
  schoolName = "",
  sessions = [],
  isSubmitting = false,
  generationError = "",
  generationResult = null,
  onClose,
  onGenerateSchool,
  onGenerateRoster,
  onGenerateBulk,
  onGenerateSingle,
  onClearFeedback,
  onPrintGeneratedItems,
}) {
  const [mode, setMode] = useState("school");
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [classId, setClassId] = useState("");
  const [singleStudentId, setSingleStudentId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");

  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [metaLoading, setMetaLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [localError, setLocalError] = useState("");

  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (
        event.key === "Escape" &&
        !isSubmitting &&
        typeof onClose === "function"
      ) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (!isOpen || !schoolId || !sessionId) {
      return undefined;
    }

    const controller = new AbortController();

    Promise.all([
      getAcademicTerms(Number(sessionId), { signal: controller.signal }),
      getAcademicClasses(
        {
          academicSessionId: Number(sessionId),
          schoolId: Number(schoolId),
        },
        { signal: controller.signal }
      ),
    ])
      .then(([termsData, classesData]) => {
        if (!controller.signal.aborted) {
          setTerms(Array.isArray(termsData) ? termsData : []);
          setClasses(Array.isArray(classesData) ? classesData : []);
          setMetaLoading(false);
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !controller.signal.aborted) {
          setLocalError(normalized.message);
          setMetaLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [isOpen, schoolId, sessionId]);

  useEffect(() => {
    if (
      !isOpen ||
      !schoolId ||
      !sessionId ||
      !termId ||
      (mode !== "bulk" && mode !== "single")
    ) {
      return undefined;
    }

    const controller = new AbortController();

    listStudents({
      schoolId: Number(schoolId),
      academicSessionId: Number(sessionId),
      academicTermId: Number(termId),
      schoolClassId: classId ? Number(classId) : undefined,
      isActive: true,
      signal: controller.signal,
    })
      .then((list) => {
        if (!controller.signal.aborted) {
          setStudents(Array.isArray(list) ? list : []);
          setStudentsLoading(false);
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !controller.signal.aborted) {
          setLocalError(normalized.message);
          setStudentsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [isOpen, schoolId, sessionId, termId, classId, mode]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) {
      return students;
    }
    return students.filter((st) => {
      const name = resolveStudentName(st).toLowerCase();
      const reg = String(st?.registration_number || "").toLowerCase();
      const sid = String(st?.id || "");
      return name.includes(q) || reg.includes(q) || sid.includes(q);
    });
  }, [students, studentSearch]);

  if (!isOpen) {
    return null;
  }

  const activeModeMeta =
    GENERATION_MODES.find((item) => item.key === mode) || GENERATION_MODES[0];
  const selectedSet = new Set(selectedStudentIds);

  function resetFeedbackIfAny() {
    setLocalError("");
    if (typeof onClearFeedback === "function") {
      onClearFeedback();
    }
  }

  function handleModeChange(nextMode) {
    setMode(nextMode);
    setSingleStudentId("");
    setSelectedStudentIds([]);
    setStudentSearch("");
    resetFeedbackIfAny();
    if (
      (nextMode === "bulk" || nextMode === "single") &&
      schoolId &&
      sessionId &&
      termId
    ) {
      setStudentsLoading(true);
    }
  }

  function handleSessionChange(nextSessionId) {
    setSessionId(nextSessionId);
    setTermId("");
    setClassId("");
    setSingleStudentId("");
    setSelectedStudentIds([]);
    setStudents([]);
    resetFeedbackIfAny();
    if (!nextSessionId) {
      setTerms([]);
      setClasses([]);
      setMetaLoading(false);
    } else {
      setMetaLoading(true);
    }
  }

  function handleTermChange(nextTermId) {
    setTermId(nextTermId);
    setSingleStudentId("");
    setSelectedStudentIds([]);
    setStudents([]);
    resetFeedbackIfAny();
    if (nextTermId && (mode === "bulk" || mode === "single")) {
      setStudentsLoading(true);
    } else {
      setStudentsLoading(false);
    }
  }

  function handleClassChange(nextClassId) {
    setClassId(nextClassId);
    setSingleStudentId("");
    setSelectedStudentIds([]);
    resetFeedbackIfAny();
    if (sessionId && termId && (mode === "bulk" || mode === "single")) {
      setStudentsLoading(true);
    }
  }

  function toggleStudentSelection(studentId) {
    setSelectedStudentIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      }
      if (prev.length >= MAX_SCRATCH_CARD_GENERATION_BATCH) {
        setLocalError(
          `Cannot select more than ${MAX_SCRATCH_CARD_GENERATION_BATCH} students in one request.`
        );
        return prev;
      }
      return [...prev, studentId];
    });
  }

  function handleSelectAllVisible() {
    const visibleIds = filteredStudents.map((st) => st.id);
    const merged = Array.from(new Set([...selectedStudentIds, ...visibleIds])).slice(
      0,
      MAX_SCRATCH_CARD_GENERATION_BATCH
    );
    setSelectedStudentIds(merged);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError("");

    if (!schoolId) {
      setLocalError("Select a school workspace before generating scratch cards.");
      return;
    }

    if (!sessionId || !termId) {
      setLocalError("Select both an academic session and an academic term.");
      return;
    }

    try {
      if (mode === "school") {
        await onGenerateSchool({
          schoolId,
          academicSessionId: Number(sessionId),
          academicTermId: Number(termId),
        });
      } else if (mode === "roster") {
        if (!classId) {
          setLocalError("Select a class for class-roster generation.");
          return;
        }
        await onGenerateRoster({
          schoolId,
          academicSessionId: Number(sessionId),
          academicTermId: Number(termId),
          schoolClassId: Number(classId),
        });
      } else if (mode === "bulk") {
        if (selectedStudentIds.length === 0) {
          setLocalError("Select at least one student for bulk generation.");
          return;
        }
        await onGenerateBulk({
          schoolId,
          academicSessionId: Number(sessionId),
          academicTermId: Number(termId),
          studentIds: selectedStudentIds,
        });
      } else if (mode === "single") {
        if (!singleStudentId) {
          setLocalError("Select one student to generate a scratch card.");
          return;
        }
        await onGenerateSingle({
          schoolId,
          academicSessionId: Number(sessionId),
          academicTermId: Number(termId),
          studentId: Number(singleStudentId),
        });
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setLocalError(normalized.message);
      }
    }
  }

  const displayError = localError || generationError;
  const generatedItems = Array.isArray(generationResult?.items)
    ? generationResult.items
    : [];
  const skippedExisting = Array.isArray(generationResult?.skippedExisting)
    ? generationResult.skippedExisting
    : [];
  const skippedIneligible = Array.isArray(generationResult?.skippedIneligible)
    ? generationResult.skippedIneligible
    : [];

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!isSubmitting && typeof onClose === "function") {
          onClose();
        }
      }}
    >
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
            <P12B className={styles.eyebrow}>Authorized Issuance</P12B>
            <H4B id={titleId} className={styles.title}>
              Generate Scratch Cards
            </H4B>
            <P14 id={descriptionId} className={styles.subtitle}>
              Issuing scope: <strong>{schoolName || `School #${schoolId}`}</strong>. Cards are
              strictly locked to the student, school, class, academic session, and academic term.
            </P14>
          </div>
        </div>

        <div className={styles.body}>
          <div
            role="tablist"
            aria-label="Scratch card generation modes"
            className={styles.modeTabs}
          >
            {GENERATION_MODES.map((item) => {
              const selected = mode === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  disabled={isSubmitting}
                  onClick={() => handleModeChange(item.key)}
                  className={`${styles.modeTab} ${
                    selected ? styles.modeTabActive : ""
                  }`}
                >
                  <P12B className={styles.modeTabText}>{item.label}</P12B>
                </button>
              );
            })}
          </div>

          <P12 className={styles.modeDescription}>{activeModeMeta.description}</P12>

          {displayError && (
            <FormError
              variant="error"
              title="Generation request issue"
              message={displayError}
            />
          )}

          {generationResult && (
            <section
              className={styles.outcomeBox}
              aria-label="Scratch card generation summary"
            >
              <div className={styles.outcomeHeader}>
                <div>
                  <P14B className={styles.outcomeTitle}>
                    Generation Completed ({generationResult.generatedCount} created)
                  </P14B>
                  <P12 className={styles.outcomeSubtitle}>
                    Skipped existing ACTIVE: {generationResult.skippedExistingCount} •
                    Skipped ineligible: {generationResult.skippedIneligibleCount}
                  </P12>
                </div>

                {generatedItems.length > 0 && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() =>
                      onPrintGeneratedItems?.(generatedItems, {
                        title: "Newly Generated Scratch Cards",
                        subtitle: `${schoolName || `School #${schoolId}`} • ${generatedItems.length} card${generatedItems.length === 1 ? "" : "s"}`,
                      })
                    }
                    className={styles.printOutcomeBtn}
                  >
                    Print Generated Cards ({generatedItems.length})
                  </Button>
                )}
              </div>

              {skippedExisting.length > 0 && (
                <div className={styles.skippedSection}>
                  <P12B className={styles.skippedHeading}>
                    Skipped — Already Holds ACTIVE Card for Selected Session &amp; Term (
                    {skippedExisting.length})
                  </P12B>
                  <ul className={styles.skippedList}>
                    {skippedExisting.map((entry, idx) => (
                      <li
                        key={`${entry.student_id}-${idx}`}
                        className={styles.skippedItem}
                      >
                        <P12 className={styles.skippedItemText}>
                          <strong>
                            {entry.registration_number || `Student #${entry.student_id}`}
                          </strong>
                          {entry.existing_card_id
                            ? ` (Existing ${formatScratchCardSerial(entry.existing_card_id)})`
                            : ""}
                          : {entry.reason}
                        </P12>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {skippedIneligible.length > 0 && (
                <div className={styles.skippedSection}>
                  <P12B className={styles.skippedHeading}>
                    Skipped — Ineligible Students ({skippedIneligible.length})
                  </P12B>
                  <ul className={styles.skippedList}>
                    {skippedIneligible.map((entry, idx) => (
                      <li
                        key={`${entry.student_id}-${idx}`}
                        className={styles.skippedItem}
                      >
                        <P12 className={styles.skippedItemText}>
                          <strong>
                            {entry.registration_number || `Student #${entry.student_id}`}
                          </strong>
                          : {entry.reason}
                        </P12>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <form id="generate-scratch-cards-form" className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.twoCol}>
              <div className={styles.field}>
                <label htmlFor="gen-session" className={styles.label}>
                  <P12B className={styles.labelText}>Academic Session *</P12B>
                </label>
                <select
                  id="gen-session"
                  value={sessionId}
                  disabled={isSubmitting}
                  onChange={(event) => handleSessionChange(event.target.value)}
                  className={styles.select}
                  required
                >
                  <option value="">Select academic session</option>
                  {sessions.map((session) => (
                    <option key={session.id} value={String(session.id)}>
                      {session.name}
                      {session.is_active ? " (Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="gen-term" className={styles.label}>
                  <P12B className={styles.labelText}>Academic Term *</P12B>
                </label>
                <select
                  id="gen-term"
                  value={termId}
                  disabled={isSubmitting || !sessionId || metaLoading}
                  onChange={(event) => handleTermChange(event.target.value)}
                  className={styles.select}
                  required
                >
                  <option value="">
                    {sessionId ? "Select academic term" : "Select session first"}
                  </option>
                  {terms.map((term) => (
                    <option key={term.id} value={String(term.id)}>
                      {term.name}
                      {term.is_active ? " (Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode !== "school" && (
              <div className={styles.field}>
                <label htmlFor="gen-class" className={styles.label}>
                  <P12B className={styles.labelText}>
                    {mode === "roster"
                      ? "School Class *"
                      : "Filter Students by Class (Optional)"}
                  </P12B>
                </label>
                <select
                  id="gen-class"
                  value={classId}
                  disabled={isSubmitting || !sessionId || metaLoading}
                  onChange={(event) => handleClassChange(event.target.value)}
                  className={styles.select}
                  required={mode === "roster"}
                >
                  <option value="">
                    {mode === "roster"
                      ? sessionId
                        ? "Select class roster"
                        : "Select session first"
                      : "All classes in selected session"}
                  </option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={String(cls.id)}>
                      {`${cls.level || ""} ${cls.arm || ""}`.trim() ||
                        `Class #${cls.id}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(mode === "bulk" || mode === "single") && (
              <div className={styles.studentPicker}>
                <div className={styles.studentPickerTop}>
                  <P12B className={styles.labelText}>
                    {mode === "bulk"
                      ? `Select Students (${selectedStudentIds.length} selected)`
                      : "Select Student *"}
                  </P12B>

                  {mode === "bulk" && filteredStudents.length > 0 && (
                    <div className={styles.pickerUtilities}>
                      <button
                        type="button"
                        onClick={handleSelectAllVisible}
                        className={styles.textBtn}
                      >
                        <P12B className={styles.textBtnLabel}>Select Visible</P12B>
                      </button>
                      {selectedStudentIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedStudentIds([])}
                          className={styles.textBtn}
                        >
                          <P12B className={styles.textBtnLabel}>Clear</P12B>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <input
                  type="search"
                  value={studentSearch}
                  disabled={!sessionId || !termId || studentsLoading}
                  onChange={(event) => setStudentSearch(event.target.value)}
                  placeholder={
                    !sessionId || !termId
                      ? "Select session and term first..."
                      : "Filter enrolled students by name or registration number..."
                  }
                  className={styles.searchInput}
                />

                {!sessionId || !termId ? (
                  <P12 className={styles.pickerEmpty}>
                    Select an academic session and term to load eligible placed students.
                  </P12>
                ) : studentsLoading ? (
                  <P12 className={styles.pickerEmpty}>
                    Loading students for the selected term...
                  </P12>
                ) : filteredStudents.length === 0 ? (
                  <P12 className={styles.pickerEmpty}>
                    No active placed students found for this scope.
                  </P12>
                ) : mode === "single" ? (
                  <select
                    aria-label="Choose individual student"
                    value={singleStudentId}
                    disabled={isSubmitting}
                    onChange={(event) => setSingleStudentId(event.target.value)}
                    className={styles.select}
                    required
                  >
                    <option value="">Choose a student...</option>
                    {filteredStudents.map((st) => (
                      <option key={st.id} value={String(st.id)}>
                        {resolveStudentName(st) || `Student #${st.id}`} (
                        {st.registration_number || `ID #${st.id}`})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className={styles.studentChecklist} role="group" aria-label="Student selection">
                    {filteredStudents.map((st) => {
                      const checked = selectedSet.has(st.id);
                      return (
                        <label key={st.id} className={styles.checkRow}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={isSubmitting}
                            onChange={() => toggleStudentSelection(st.id)}
                            className={styles.checkbox}
                          />
                          <div className={styles.checkCopy}>
                            <P14 className={styles.checkName}>
                              {resolveStudentName(st) || `Student #${st.id}`}
                            </P14>
                            <P12 className={styles.checkMeta}>
                              {st.registration_number || `ID #${st.id}`}
                            </P12>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </form>
        </div>

        <div className={styles.footer}>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
            className={styles.actionBtn}
          >
            Close
          </Button>
          <Button
            type="submit"
            form="generate-scratch-cards-form"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Generating..."
            className={styles.actionBtn}
          >
            {mode === "school"
              ? "Generate for Whole School"
              : mode === "roster"
                ? "Generate for Class Roster"
                : mode === "bulk"
                  ? "Generate Selected Batch"
                  : "Generate Single Card"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default GenerateScratchCardsModal;
