import { useEffect, useId, useState } from "react";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ReassignTeacherDialog.module.css";

function ReassignTeacherDialog({
  isOpen = false,
  assignment = null,
  subjectLabel = "",
  classLabel = "",
  termLabel = "",
  currentTeacherName = "",
  activeTeachers = [],
  isSubmitting = false,
  apiError = "",
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const [newTeacherId, setNewTeacherId] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (
        event.key === "Escape" &&
        !isSubmitting &&
        typeof onCancel === "function"
      ) {
        onCancel();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen || !assignment) {
    return null;
  }

  const candidateTeachers = (
    Array.isArray(activeTeachers) ? activeTeachers : []
  ).filter((t) => t.id !== assignment.teacher_id);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    if (!newTeacherId) {
      setValidationError("Select the new teacher to reassign to.");
      return;
    }

    setValidationError("");
    await onConfirm(assignment.id, Number(newTeacherId));
  }

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!isSubmitting && typeof onCancel === "function") {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <H4B id={titleId} className={styles.title}>
            Reassign Subject Teacher
          </H4B>
          <P14 className={styles.context}>
            {subjectLabel} • {classLabel} • {termLabel}
          </P14>
        </div>

        <div className={styles.noticeBox}>
          <P12B className={styles.noticeTitle}>
            History-preserving reassignment
          </P12B>
          <P12 className={styles.noticeCopy}>
            Reassigning deactivates the current assignment for{" "}
            {currentTeacherName} and creates a new active assignment record for
            the selected teacher.
          </P12>
        </div>

        {(validationError || apiError) && (
          <FormError variant="error" message={validationError || apiError} />
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="reassign-teacher-select" className={styles.label}>
              <P14B className={styles.labelText}>New Eligible Active Teacher</P14B>
            </label>
            <select
              id="reassign-teacher-select"
              value={newTeacherId}
              disabled={isSubmitting || candidateTeachers.length === 0}
              onChange={(e) => {
                setValidationError("");
                setNewTeacherId(e.target.value);
              }}
              className={styles.select}
            >
              <option value="">
                {candidateTeachers.length === 0
                  ? "No other active teachers available"
                  : "Select new teacher..."}
              </option>
              {candidateTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} ({t.email})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancel}
              className={styles.btn}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Reassigning..."
              disabled={candidateTeachers.length === 0}
              className={styles.btn}
            >
              Confirm Reassignment
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReassignTeacherDialog;
