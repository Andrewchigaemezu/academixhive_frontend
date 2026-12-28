import { useMemo, useState } from "react";
import { validatePsychomotorSkillForm } from "../../api/resultConfigurationApi";
import P14B from "../../utilities/P14";
import P12 from "../../utilities/P12";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./PsychomotorSkillModal.module.css";

function PsychomotorSkillModal({
  isOpen = false,
  skill = null,
  existingSkills = [],
  isSubmitting = false,
  submitError = "",
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(skill?.id);

  const [name, setName] = useState(skill?.name ?? "");
  const [isActive, setIsActive] = useState(
    skill?.is_active !== undefined ? Boolean(skill.is_active) : true
  );
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const validation = useMemo(
    () =>
      validatePsychomotorSkillForm(
        { name, is_active: isActive },
        existingSkills,
        skill?.id ?? null
      ),
    [name, isActive, existingSkills, skill]
  );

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
      title={isEditing ? `Edit Psychomotor Skill` : "Add Psychomotor Skill"}
      subtitle={
        isEditing
          ? "Rename this skill or change whether it appears on active evaluation sheets."
          : "Create a psychomotor domain skill for form teachers to evaluate (rating scale 1–4)."
      }
      isSubmitting={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleFormSubmit} noValidate className={styles.form}>
        {submitError && <FormError message={submitError} />}

        <Input
          id="psychomotor-skill-name"
          label="Skill Name"
          required
          disabled={isSubmitting}
          value={name}
          placeholder="e.g. Punctuality"
          hint="Unique name within this school (up to 100 characters)."
          error={submitAttempted ? validation.errors.name : ""}
          onChange={(e) => setName(e.target.value)}
        />

        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={isActive}
            disabled={isSubmitting}
            onChange={(e) => setIsActive(e.target.checked)}
            className={styles.checkbox}
          />
          <span className={styles.checkboxCopy}>
            <P14B className={styles.checkboxTitle}>Active Skill</P14B>
            <P12 className={styles.checkboxHint}>
              Only active skills are shown to teachers during student
              psychomotor evaluation.
            </P12>
          </span>
        </label>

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
            loadingText={isEditing ? "Saving Skill..." : "Adding Skill..."}
            className={styles.actionBtn}
          >
            {isEditing ? "Save Changes" : "Add Skill"}
          </Button>
        </div>
      </form>
    </AcademicEntityModal>
  );
}

export default PsychomotorSkillModal;
