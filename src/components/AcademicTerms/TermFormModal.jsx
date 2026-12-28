import { useState } from "react";
import { useForm } from "react-hook-form";
import P12 from "../../utilities/P12";
import P14B from "../../utilities/P14";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./TermFormModal.module.css";

function TermFormModal({
  isOpen = false,
  mode = "create",
  parentSession = null,
  initialTerm = null,
  onSubmit,
  onClose,
}) {
  const [submitError, setSubmitError] = useState("");
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    values: {
      name: initialTerm?.name || "",
      term_number: String(initialTerm?.term_number || "1"),
      start_date: initialTerm?.start_date || parentSession?.start_date || "",
      end_date: initialTerm?.end_date || parentSession?.end_date || "",
    },
  });

  async function handleFormSubmit(values) {
    if (isSubmitting) {
      return;
    }
    setSubmitError("");
    try {
      await onSubmit({
        name: values.name.trim(),
        term_number: Number(values.term_number),
        start_date: values.start_date,
        end_date: values.end_date,
      });
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to save academic term. Check dates and fields."
      );
    }
  }

  return (
    <AcademicEntityModal
      isOpen={isOpen}
      title={isEdit ? "Edit Academic Term" : "Add Academic Term"}
      subtitle={
        parentSession
          ? `Session: ${parentSession.name} (${parentSession.start_date} to ${parentSession.end_date})`
          : "Configure term number, name, and date range."
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        {submitError && <FormError message={submitError} />}

        <div className={styles.topRow}>
          <div className={styles.selectField}>
            <label htmlFor="term-number-select" className={styles.label}>
              <P14B className={styles.labelText}>
                Term Number <span className={styles.required}>*</span>
              </P14B>
            </label>
            <select
              id="term-number-select"
              disabled={isSubmitting}
              className={styles.select}
              {...register("term_number", {
                required: "Term number is required.",
                validate: (val) =>
                  ["1", "2", "3"].includes(String(val)) ||
                  "Term number must be 1, 2, or 3.",
              })}
            >
              <option value="1">1 (First Term)</option>
              <option value="2">2 (Second Term)</option>
              <option value="3">3 (Third Term)</option>
            </select>
            {errors.term_number && (
              <P12 role="alert" className={styles.errorText}>
                {errors.term_number.message}
              </P12>
            )}
          </div>

          <Input
            label="Term Name"
            placeholder="e.g. First Term"
            required
            disabled={isSubmitting}
            error={errors.name?.message}
            {...register("name", {
              required: "Term name is required.",
              maxLength: {
                value: 20,
                message: "Term name must not exceed 20 characters.",
              },
              validate: (v) => v.trim().length > 0 || "Term name cannot be blank.",
            })}
          />
        </div>

        <div className={styles.dateRow}>
          <Input
            label="Start Date"
            type="date"
            required
            disabled={isSubmitting}
            error={errors.start_date?.message}
            {...register("start_date", {
              required: "Start date is required.",
              validate: (val) => {
                if (
                  parentSession?.start_date &&
                  parentSession?.end_date &&
                  (val < parentSession.start_date || val > parentSession.end_date)
                ) {
                  return `Must fall within session range (${parentSession.start_date} – ${parentSession.end_date}).`;
                }
                return true;
              },
            })}
          />

          <Input
            label="End Date"
            type="date"
            required
            disabled={isSubmitting}
            error={errors.end_date?.message}
            {...register("end_date", {
              required: "End date is required.",
              validate: (endVal) => {
                const startVal = getValues("start_date");
                if (startVal && endVal && startVal > endVal) {
                  return "End date cannot be earlier than start date.";
                }
                if (
                  parentSession?.start_date &&
                  parentSession?.end_date &&
                  (endVal < parentSession.start_date || endVal > parentSession.end_date)
                ) {
                  return `Must fall within session range (${parentSession.start_date} – ${parentSession.end_date}).`;
                }
                return true;
              },
            })}
          />
        </div>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText={isEdit ? "Saving..." : "Adding..."}
          >
            {isEdit ? "Save Changes" : "Add Term"}
          </Button>
        </div>
      </form>
    </AcademicEntityModal>
  );
}

export default TermFormModal;
