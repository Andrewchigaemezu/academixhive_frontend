import { useState } from "react";
import { useForm } from "react-hook-form";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./SubjectFormModal.module.css";

function SubjectFormModal({
  isOpen = false,
  mode = "create",
  initialSubject = null,
  onSubmit,
  onClose,
}) {
  const [submitError, setSubmitError] = useState("");
  const isEdit = mode === "edit";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    values: {
      name: initialSubject?.name || "",
      code: initialSubject?.code || "",
    },
  });

  async function handleFormSubmit(values) {
    if (isSubmitting) {
      return;
    }
    setSubmitError("");
    const trimmedName = values.name.trim();
    const trimmedCode = values.code.trim();

    try {
      if (isEdit) {
        await onSubmit({
          name: trimmedName,
          code: trimmedCode ? trimmedCode : null,
        });
      } else {
        await onSubmit({
          name: trimmedName,
          code: trimmedCode || undefined,
        });
      }
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to save subject. Please review your entries."
      );
    }
  }

  return (
    <AcademicEntityModal
      isOpen={isOpen}
      title={isEdit ? "Edit Subject" : "Add Subject"}
      subtitle={
        isEdit
          ? "Update subject name or optional code for this school."
          : "Register a new subject in the school’s curriculum catalog."
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        {submitError && <FormError message={submitError} />}

        <Input
          label="Subject Name"
          placeholder="e.g. Mathematics"
          required
          disabled={isSubmitting}
          error={errors.name?.message}
          {...register("name", {
            required: "Subject name is required.",
            maxLength: {
              value: 150,
              message: "Subject name must not exceed 150 characters.",
            },
            validate: (v) => v.trim().length > 0 || "Subject name cannot be blank.",
          })}
        />

        <Input
          label="Subject Code (Optional)"
          placeholder="e.g. MTH101"
          hint={
            isEdit
              ? "Leave blank to remove code. Must be unique within this school."
              : "Optional short code (max 30 characters)."
          }
          disabled={isSubmitting}
          error={errors.code?.message}
          {...register("code", {
            maxLength: {
              value: 30,
              message: "Subject code must not exceed 30 characters.",
            },
          })}
        />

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
            {isEdit ? "Save Changes" : "Create Subject"}
          </Button>
        </div>
      </form>
    </AcademicEntityModal>
  );
}

export default SubjectFormModal;
