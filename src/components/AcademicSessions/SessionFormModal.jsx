import { useState } from "react";
import { useForm } from "react-hook-form";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import styles from "./SessionFormModal.module.css";

function SessionFormModal({
  isOpen = false,
  mode = "create",
  initialSession = null,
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
      name: initialSession?.name || "",
      start_date: initialSession?.start_date || "",
      end_date: initialSession?.end_date || "",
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
        start_date: values.start_date,
        end_date: values.end_date,
      });
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to save academic session. Please check your inputs."
      );
    }
  }

  return (
    <AcademicEntityModal
      isOpen={isOpen}
      title={isEdit ? "Edit Academic Session" : "Create Academic Session"}
      subtitle={
        isEdit
          ? "Update session name or calendar boundaries."
          : "Define a new academic year calendar for this school."
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        {submitError && <FormError message={submitError} />}

        <Input
          label="Session Name"
          placeholder="e.g. 2026/2027"
          required
          disabled={isSubmitting}
          error={errors.name?.message}
          {...register("name", {
            required: "Session name is required.",
            maxLength: {
              value: 50,
              message: "Session name must not exceed 50 characters.",
            },
            validate: (v) => v.trim().length > 0 || "Session name cannot be blank.",
          })}
        />

        <div className={styles.dateRow}>
          <Input
            label="Start Date"
            type="date"
            required
            disabled={isSubmitting}
            error={errors.start_date?.message}
            {...register("start_date", {
              required: "Start date is required.",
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
            loadingText={isEdit ? "Saving..." : "Creating..."}
          >
            {isEdit ? "Save Changes" : "Create Session"}
          </Button>
        </div>
      </form>
    </AcademicEntityModal>
  );
}

export default SessionFormModal;
