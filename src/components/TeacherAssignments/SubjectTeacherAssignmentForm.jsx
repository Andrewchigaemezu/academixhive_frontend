import { useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./SubjectTeacherAssignmentForm.module.css";

function SubjectTeacherAssignmentForm({
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClass = null,
  activeOfferings = [],
  loadingOfferings = false,
  offeringsError = "",
  activeTeachers = [],
  teachersError = "",
  isSubmitting = false,
  apiError = "",
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onSubmit,
}) {
  const [offeringContextKey, setOfferingContextKey] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [validationError, setValidationError] = useState("");

  const currentContextKey = `${selectedSession?.id || ""}:${
    selectedTerm?.id || ""
  }:${selectedClass?.id || ""}`;

  const effectiveSubjectId =
    offeringContextKey === currentContextKey &&
    activeOfferings.some((o) => String(o.subject_id) === String(selectedSubjectId))
      ? selectedSubjectId
      : "";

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
    if (!effectiveSubjectId) {
      setValidationError(
        "Select an active subject offering for this class and term."
      );
      return;
    }
    if (!teacherId) {
      setValidationError("Select an eligible active teacher.");
      return;
    }

    setValidationError("");
    const succeeded = await onSubmit({
      teacher_id: Number(teacherId),
      subject_id: Number(effectiveSubjectId),
      school_class_id: selectedClass.id,
      academic_term_id: selectedTerm.id,
    });

    if (succeeded) {
      setSelectedSubjectId("");
      setTeacherId("");
    }
  }

  return (
    <section
      className={styles.card}
      aria-labelledby="assign-subject-teacher-heading"
    >
      <div className={styles.header}>
        <H4B id="assign-subject-teacher-heading" className={styles.title}>
          Assign Subject Teacher
        </H4B>
        <P14 className={styles.subtitle}>
          Subject teachers may only be assigned to subjects actively offered by
          the selected class and term. Selecting an offering sends its subject
          to the backend.
        </P14>
      </div>

      {(validationError || apiError || offeringsError) && (
        <FormError
          variant="error"
          message={validationError || apiError || offeringsError}
        />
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
            <label htmlFor="st-form-session" className={styles.label}>
              <P12B className={styles.labelText}>Academic Session</P12B>
            </label>
            <select
              id="st-form-session"
              value={selectedSession?.id || ""}
              disabled={isSubmitting || sessions.length === 0}
              onChange={(e) => {
                setValidationError("");
                setSelectedSubjectId("");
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
            <label htmlFor="st-form-term" className={styles.label}>
              <P12B className={styles.labelText}>Academic Term</P12B>
            </label>
            <select
              id="st-form-term"
              value={selectedTerm?.id || ""}
              disabled={isSubmitting || terms.length === 0}
              onChange={(e) => {
                setValidationError("");
                setSelectedSubjectId("");
                onSelectTerm(Number(e.target.value));
              }}
              className={styles.select}
            >
              {terms.length === 0 ? (
                <option value="">No terms in session</option>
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
            <label htmlFor="st-form-class" className={styles.label}>
              <P12B className={styles.labelText}>Class & Arm</P12B>
            </label>
            <select
              id="st-form-class"
              value={selectedClass?.id || ""}
              disabled={isSubmitting || classes.length === 0}
              onChange={(e) => {
                setValidationError("");
                setSelectedSubjectId("");
                onSelectClass(Number(e.target.value));
              }}
              className={styles.select}
            >
              {classes.length === 0 ? (
                <option value="">No classes in session</option>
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
            <label htmlFor="st-form-offering" className={styles.label}>
              <P12B className={styles.labelText}>Active Subject Offering</P12B>
            </label>
            <select
              id="st-form-offering"
              value={effectiveSubjectId}
              disabled={
                isSubmitting ||
                loadingOfferings ||
                !selectedClass?.id ||
                !selectedTerm?.id ||
                activeOfferings.length === 0
              }
              onChange={(e) => {
                setValidationError("");
                setOfferingContextKey(currentContextKey);
                setSelectedSubjectId(e.target.value);
              }}
              className={styles.select}
            >
              <option value="">
                {loadingOfferings
                  ? "Loading active offerings..."
                  : activeOfferings.length === 0
                    ? "No active subject offerings"
                    : "Select an offered subject..."}
              </option>
              {activeOfferings.map((o) => (
                <option key={o.id} value={o.subject_id}>
                  {o.subject_name}
                  {o.subject_code ? ` (${o.subject_code})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="st-form-teacher" className={styles.label}>
              <P12B className={styles.labelText}>Eligible Active Teacher</P12B>
            </label>
            <select
              id="st-form-teacher"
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

        {!loadingOfferings &&
          selectedClass?.id &&
          selectedTerm?.id &&
          activeOfferings.length === 0 && (
            <div className={styles.noOfferingsNotice}>
              <P12 className={styles.noticeText}>
                {`No active subject offerings exist for ${selectedClass.level} ${selectedClass.arm} in ${selectedTerm.name}. Configure subject offerings before assigning a subject teacher.`}
              </P12>
              <Link
                to={`/dashboard/academic/subject-offerings?sessionId=${selectedSession?.id}&termId=${selectedTerm.id}&classId=${selectedClass.id}`}
                className={styles.offeringLink}
              >
                <P12B className={styles.offeringLinkText}>
                  Configure Subject Offerings →
                </P12B>
              </Link>
            </div>
          )}

        <div className={styles.footerRow}>
          <P12 className={styles.hint}>
            Only one active teacher can hold a given subject, class, and term at
            a time.
          </P12>

          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Assigning..."
            disabled={
              loadingOfferings ||
              !selectedTerm?.id ||
              !selectedClass?.id ||
              activeOfferings.length === 0 ||
              activeTeachers.length === 0
            }
            className={styles.submitBtn}
          >
            Assign Subject Teacher
          </Button>
        </div>
      </form>
    </section>
  );
}

export default SubjectTeacherAssignmentForm;
