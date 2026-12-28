import { useMemo, useState } from "react";
import {
  DEFAULT_ASSESSMENT_WEIGHTS,
  validateAssessmentWeightsForm,
} from "../../api/resultConfigurationApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./AssessmentWeightsTab.module.css";

function AssessmentWeightsTab({
  config = null,
  isLoading = false,
  loadError = "",
  isSaving = false,
  saveError = "",
  saveFeedback = null,
  onRetry,
  onSaveWeights,
}) {
  const effectiveConfig = config || DEFAULT_ASSESSMENT_WEIGHTS;
  const savedCa = effectiveConfig.ca_weight ?? DEFAULT_ASSESSMENT_WEIGHTS.ca_weight;
  const savedExam = effectiveConfig.exam_weight ?? DEFAULT_ASSESSMENT_WEIGHTS.exam_weight;
  const isDefault = Boolean(effectiveConfig.is_using_default_weights);

  const [caInput, setCaInput] = useState(String(savedCa));
  const [examInput, setExamInput] = useState(String(savedExam));
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const validation = useMemo(
    () => validateAssessmentWeightsForm(caInput, examInput),
    [caInput, examInput]
  );

  const isDirty =
    String(caInput).trim() !== String(savedCa) ||
    String(examInput).trim() !== String(savedExam);

  const showTotalOk = validation.liveTotal === 100 && validation.isValid;

  function handleReset() {
    setSubmitAttempted(false);
    setCaInput(String(savedCa));
    setExamInput(String(savedExam));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving || isLoading) {
      return;
    }
    setSubmitAttempted(true);

    if (!validation.isValid || !validation.values) {
      return;
    }

    await onSaveWeights?.(validation.values);
  }

  if (loadError) {
    return (
      <section
        id="result-config-panel-weights"
        role="tabpanel"
        aria-labelledby="result-config-tab-weights"
        className={styles.card}
      >
        <FormError
          variant="error"
          title="Unable to load assessment weights"
          message={loadError}
        />
        {typeof onRetry === "function" && (
          <div>
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              className={styles.secondaryBtn}
            >
              Retry
            </Button>
          </div>
        )}
      </section>
    );
  }

  if (isLoading) {
    return (
      <section
        id="result-config-panel-weights"
        role="tabpanel"
        aria-labelledby="result-config-tab-weights"
        className={styles.card}
        aria-label="Loading assessment weights"
      >
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonGrid}>
          <div className={styles.skeletonField} />
          <div className={styles.skeletonField} />
        </div>
      </section>
    );
  }

  return (
    <section
      id="result-config-panel-weights"
      role="tabpanel"
      aria-labelledby="result-config-tab-weights"
      className={styles.card}
    >
      <div className={styles.headerRow}>
        <div className={styles.headerCopy}>
          <div className={styles.badges}>
            <span
              className={`${styles.sourceBadge} ${
                isDefault ? styles.sourceDefault : styles.sourceSchool
              }`}
            >
              <P12B className={styles.sourceBadgeText}>
                {isDefault ? "System Default (40 / 60)" : "School Configuration"}
              </P12B>
            </span>
            <span className={styles.splitBadge}>
              <P12B className={styles.splitBadgeText}>
                {`Active Split: CA ${savedCa}% | Exam ${savedExam}%`}
              </P12B>
            </span>
          </div>
          <H4B className={styles.title}>CA &amp; Exam Assessment Weights</H4B>
          <P14 className={styles.subtitle}>
            Define how Continuous Assessment (CA) and Terminal Examination (Exam)
            contribute out of 100 for future score entries and result
            computations.
          </P14>
        </div>
      </div>

      {isDefault && (
        <div className={styles.defaultBanner} role="status">
          <P12B className={styles.defaultBannerTitle}>
            Using System Default Weights (CA = 40, Exam = 60)
          </P12B>
          <P12 className={styles.defaultBannerBody}>
            No school-specific assessment weight configuration has been saved yet.
            Save changes below to customize your CA and Exam split without affecting
            existing grading bands.
          </P12>
        </div>
      )}

      {saveFeedback?.message && (
        <FormError
          variant={saveFeedback.variant || "success"}
          title={saveFeedback.title}
          message={saveFeedback.message}
        />
      )}

      {saveError && (
        <FormError
          variant="error"
          title="Could not save assessment weights"
          message={saveError}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <div className={styles.inputsGrid}>
          <Input
            id="result-config-ca-weight"
            label="CA Weight"
            type="text"
            inputMode="numeric"
            required
            disabled={isSaving}
            value={caInput}
            placeholder="1–99"
            hint="Whole integer from 1 to 99 (default 40)."
            error={
              (submitAttempted || isDirty) && validation.errors.ca_weight
                ? validation.errors.ca_weight
                : ""
            }
            onChange={(e) => setCaInput(e.target.value)}
          />

          <Input
            id="result-config-exam-weight"
            label="Exam Weight"
            type="text"
            inputMode="numeric"
            required
            disabled={isSaving}
            value={examInput}
            placeholder="1–99"
            hint="Whole integer from 1 to 99 (default 60)."
            error={
              (submitAttempted || isDirty) && validation.errors.exam_weight
                ? validation.errors.exam_weight
                : ""
            }
            onChange={(e) => setExamInput(e.target.value)}
          />
        </div>

        <div
          className={`${styles.totalCard} ${
            showTotalOk ? styles.totalCardValid : styles.totalCardInvalid
          }`}
          role="status"
          aria-live="polite"
        >
          <div className={styles.totalCopy}>
            <P12B className={styles.totalLabel}>Total Assessment Weight</P12B>
            <P12 className={styles.totalHint}>
              {showTotalOk
                ? "Valid configuration: CA Weight + Exam Weight equals 100."
                : validation.errors.total ||
                  "Both weights must be integers between 1 and 99 summing to exactly 100."}
            </P12>
          </div>
          <span className={styles.totalValue}>
            <H4B className={styles.totalNumber}>
              {validation.liveTotal !== null
                ? `${validation.liveTotal} / 100`
                : "— / 100"}
            </H4B>
          </span>
        </div>

        <div className={styles.noteBox}>
          <P12 className={styles.noteText}>
            Note: Lowering a weight cap is blocked if unfinalized raw student
            scores already exceed the new limit. Previously computed runs retain
            their historical CA/Exam weight snapshots.
          </P12>
        </div>

        <div className={styles.actions}>
          {isDirty && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={handleReset}
              className={styles.secondaryBtn}
            >
              Reset
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            loadingText="Saving Weights..."
            disabled={isSaving || !validation.isValid}
            className={styles.primaryBtn}
          >
            Save Changes
          </Button>
        </div>
      </form>
    </section>
  );
}

export default AssessmentWeightsTab;
