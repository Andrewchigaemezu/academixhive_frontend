import { useState } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./FormTeacherAssignmentForm.module.css";

function FormTeacherAssignmentForm({
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClass = null,
  activeTeachers = [],
  isSubmitting = false,
  apiError = "",
  teachersError = "",
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onSubmit,
}) {
  const [teacherId, setTeacherId] = useState("");
  const [isPortfolio, setIsPortfolio] = useState(false);
  const [validationError, setValidationError] = useState("");

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    if (!selectedSession?.id) {
      setValidationError("Select an academic session first.");
      return;
    }
    if (!selectedTerm?.id) {
      setValidationError("Select an academic term.");
      return;
    }
    if (!selectedClass?.id) {
      setValidationError("Select a class & arm.");
      return;
    }
    if (!teacherId) {
      setValidationError("Select an eligible active teacher.");
      return;
    }

    setValidationError("");
    const succeeded = await onSubmit({
      teacher_id: Number(teacherId),
      school_class_id: selectedClass.id,
      academic_term_id: selectedTerm.id,
      is_portfolio: Boolean(isPortfolio),
    });

    if (succeeded) {
      setTeacherId("");
      setIsPortfolio(false);
    }
  }

  return (
    <section
      className={styles.card}
      aria-labelledby="assign-form-teacher-heading"
    >
      <div className={styles.header}>
        <H4B id="assign-form-teacher-heading" className={styles.title}>
          Assign Form Teacher
        </H4B>
        <P14 className={styles.subtitle}>
          Assign an active teacher to a class for the selected academic term.
          At most one active portfolio form teacher is permitted per class and
          term.
        </P14>
      </div>

      {(validationError || apiError) && (
        <FormError variant="error" message={validationError || apiError} />
      )}

      {teachersError && (
        <FormError
          variant="warning"
          title="Teacher list unavailable"
          message={teachersError}
        />
      )}

      <form className={styles.form} onSubmit={handleFormSubmit} noValidate>
        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor="ft-session-select" className={styles.label}>
              <P12B className={styles.labelText}>Academic Session</P12B>
            </label>
            <select
              id="ft-session-select"
              value={selectedSession?.id || ""}
              disabled={isSubmitting || sessions.length === 0}
              onChange={(e) => {
                setValidationError("");
                onSelectSession(Number(e.target.value));
              }}
              className={styles.select}
            >
              {sessions.length === 0 ? (
                <option value="">No sessions available</option>
              ) : (
                sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.is_active ? " (Active)" : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="ft-term-select" className={styles.label}>
              <P12B className={styles.labelText}>Academic Term</P12B>
            </label>
            <select
              id="ft-term-select"
              value={selectedTerm?.id || ""}
              disabled={isSubmitting || terms.length === 0}
              onChange={(e) => {
                setValidationError("");
                onSelectTerm(Number(e.target.value));
              }}
              className={styles.select}
            >
              {terms.length === 0 ? (
                <option value="">No terms in selected session</option>
              ) : (
                terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    Term {t.term_number} — {t.name}
                    {t.is_active ? " (Active)" : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="ft-class-select" className={styles.label}>
              <P12B className={styles.labelText}>Class & Arm</P12B>
            </label>
            <select
              id="ft-class-select"
              value={selectedClass?.id || ""}
              disabled={isSubmitting || classes.length === 0}
              onChange={(e) => {
                setValidationError("");
                onSelectClass(Number(e.target.value));
              }}
              className={styles.select}
            >
              {classes.length === 0 ? (
                <option value="">No classes in selected session</option>
              ) : (
                classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.level} {c.arm}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="ft-teacher-select" className={styles.label}>
              <P12B className={styles.labelText}>Eligible Active Teacher</P12B>
            </label>
            <select
              id="ft-teacher-select"
              value={teacherId}
              disabled={isSubmitting || activeTeachers.length === 0}
              onChange={(e) => {
                setValidationError("");
                setTeacherId(e.target.value);
              }}
              className={styles.select}
            >
              <option value="">
                {activeTeachers.length === 0
                  ? "No active teachers available"
                  : "Select an active teacher..."}
              </option>
              {activeTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} ({t.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.bottomRow}>
          <label htmlFor="ft-portfolio-checkbox" className={styles.checkboxRow}>
            <input
              id="ft-portfolio-checkbox"
              type="checkbox"
              checked={isPortfolio}
              disabled={isSubmitting}
              onChange={(e) => setIsPortfolio(e.target.checked)}
              className={styles.checkbox}
            />
            <span className={styles.checkboxCopy}>
              <P14B className={styles.checkboxTitle}>
                Portfolio Responsibility (Lead Form Teacher)
              </P14B>
              <P12 className={styles.checkboxHint}>
                Only one active portfolio form teacher may be assigned to a
                class in a term.
              </P12>
            </span>
          </label>

          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Assigning..."
            disabled={
              !selectedTerm?.id ||
              !selectedClass?.id ||
              activeTeachers.length === 0
            }
            className={styles.submitBtn}
          >
            Assign Form Teacher
          </Button>
        </div>
      </form>
    </section>
  );
}

export default FormTeacherAssignmentForm;
