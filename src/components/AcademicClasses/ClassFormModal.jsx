import { useState } from "react";
import { useForm } from "react-hook-form";
import { ALLOWED_CLASS_LEVELS } from "../../api/academicSetupApi";
import P12 from "../../utilities/P12";
import P14B from "../../utilities/P14";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./ClassFormModal.module.css";

function ClassFormModal({
  isOpen = false,
  mode = "create",
  parentSession = null,
  initialSchoolClass = null,
  defaultLevel = ALLOWED_CLASS_LEVELS[0],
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
      level: initialSchoolClass?.level || defaultLevel,
      arm: initialSchoolClass?.arm || "",
    },
  });

  async function handleFormSubmit(values) {
    if (isSubmitting) {
      return;
    }
    setSubmitError("");
    try {
      await onSubmit({
        level: values.level,
        arm: values.arm.trim(),
      });
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to save class arm. Please check your entries."
      );
    }
  }

  return (
    <AcademicEntityModal
      isOpen={isOpen}
      title={isEdit ? "Edit Class / Arm" : "Create Class & Arm"}
      subtitle={
        parentSession
          ? `Academic Session: ${parentSession.name}`
          : "Specify class level and arm designation."
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form className={styles.form} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        {submitError && <FormError message={submitError} />}

        <div className={styles.selectField}>
          <label htmlFor="class-level-select" className={styles.label}>
            <P14B className={styles.labelText}>
              Class Level <span className={styles.required}>*</span>
            </P14B>
          </label>
          <select
            id="class-level-select"
            disabled={isSubmitting}
            className={styles.select}
            {...register("level", {
              required: "Class level is required.",
            })}
          >
            {ALLOWED_CLASS_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
          {errors.level && (
            <P12 role="alert" className={styles.errorText}>
              {errors.level.message}
            </P12>
          )}
        </div>

        <Input
          label="Arm Name"
          placeholder="e.g. A, Gold, Science"
          hint="Maximum 50 characters. Each Level + Arm pair must be unique within the session."
          required
          disabled={isSubmitting}
          error={errors.arm?.message}
          {...register("arm", {
            required: "Class arm is required.",
            maxLength: {
              value: 50,
              message: "Class arm must not exceed 50 characters.",
            },
            validate: (v) => v.trim().length > 0 || "Class arm cannot be blank.",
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
            {isEdit ? "Save Changes" : "Create Class Arm"}
          </Button>
        </div>
      </form>
    </AcademicEntityModal>
  );
}

export default ClassFormModal;
