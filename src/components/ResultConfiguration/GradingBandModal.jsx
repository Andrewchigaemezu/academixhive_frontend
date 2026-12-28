import { useMemo, useState } from "react";
import { validateGradingBandForm } from "../../api/resultConfigurationApi";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./GradingBandModal.module.css";

function GradingBandModal({
  isOpen = false,
  band = null,
  existingBands = [],
  isSubmitting = false,
  submitError = "",
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(band?.id);
  const nextDefaultOrder = (Array.isArray(existingBands) ? existingBands.length : 0) + 1;

  const [formValues, setFormValues] = useState(() => ({
    grade: band?.grade ?? "",
    min_score: band?.min_score !== undefined ? String(band.min_score) : "",
    max_score: band?.max_score !== undefined ? String(band.max_score) : "",
    remark: band?.remark ?? "",
    display_order:
      band?.display_order !== undefined
        ? String(band.display_order)
        : String(nextDefaultOrder),
  }));
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const validation = useMemo(
    () =>
      validateGradingBandForm(
        formValues,
        existingBands,
        band?.id ?? null
      ),
    [formValues, existingBands, band]
  );

  function updateField(field, value) {
    setFormValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    setSubmitAttempted(true);

    if (!validation.isValid || !validation.values) {
      return;
    }

    await onSubmit?.(validation.values);
  }

  return (
    <AcademicEntityModal
      isOpen={isOpen}
      title={isEditing ? `Edit Grading Band (${band.grade})` : "Add Grading Band"}
      subtitle={
        isEditing
          ? "Update grade label, score range, remark, or display order for future result computations."
          : "Define a non-overlapping score range (0–100) for this school's grading scale."
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleFormSubmit} noValidate className={styles.form}>
        {submitError && <FormError message={submitError} />}

        <div className={styles.rowTwo}>
          <Input
            id="grading-band-grade"
            label="Grade"
            required
            disabled={isSubmitting}
            value={formValues.grade}
            placeholder="e.g. A"
            hint="Unique label within this school."
            error={submitAttempted ? validation.errors.grade : ""}
            onChange={(e) => updateField("grade", e.target.value)}
          />

          <Input
            id="grading-band-order"
            label="Display Order"
            type="text"
            inputMode="numeric"
            required
            disabled={isSubmitting}
            value={formValues.display_order}
            placeholder={isEditing ? `1–${existingBands.length}` : String(nextDefaultOrder)}
            hint={
              existingBands.length === 0
                ? "Must be 1 for the first band."
                : `Position 1–${isEditing ? existingBands.length : nextDefaultOrder}.`
            }
            error={submitAttempted ? validation.errors.display_order : ""}
            onChange={(e) => updateField("display_order", e.target.value)}
          />
        </div>

        <div className={styles.rowTwo}>
          <Input
            id="grading-band-min"
            label="Minimum Score"
            type="text"
            inputMode="numeric"
            required
            disabled={isSubmitting}
            value={formValues.min_score}
            placeholder="0–100"
            error={submitAttempted ? validation.errors.min_score : ""}
            onChange={(e) => updateField("min_score", e.target.value)}
          />

          <Input
            id="grading-band-max"
            label="Maximum Score"
            type="text"
            inputMode="numeric"
            required
            disabled={isSubmitting}
            value={formValues.max_score}
            placeholder="0–100"
            error={submitAttempted ? validation.errors.max_score : ""}
            onChange={(e) => updateField("max_score", e.target.value)}
          />
        </div>

        <Input
          id="grading-band-remark"
          label="Remark"
          required
          disabled={isSubmitting}
          value={formValues.remark}
          placeholder="e.g. Excellent"
          error={submitAttempted ? validation.errors.remark : ""}
          onChange={(e) => updateField("remark", e.target.value)}
        />

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
            className={styles.actionBtn}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText={isEditing ? "Saving Band..." : "Adding Band..."}
            className={styles.actionBtn}
          >
            {isEditing ? "Save Changes" : "Add Grading Band"}
          </Button>
        </div>
      </form>
    </AcademicEntityModal>
  );
}

export default GradingBandModal;
