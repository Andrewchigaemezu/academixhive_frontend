import { useState } from "react";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import AcademicEntityModal from "../AcademicSetup/AcademicEntityModal";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./UnlockRunModal.module.css";

function UnlockRunModal({
  isOpen = false,
  run = null,
  schoolName = "",
  sessionName = "",
  termName = "",
  classLabel = "",
  isSubmitting = false,
  error = "",
  onConfirm,
  onCancel,
}) {
  const [unlockReason, setUnlockReason] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting || !run) {
      return;
    }
    onConfirm?.(unlockReason);
  }

  return (
    <AcademicEntityModal
      isOpen={isOpen && Boolean(run)}
      title="Confirm Unlock Computation Run"
      subtitle={
        run
          ? `Unlock Run #${run.id} (Version v${run.computation_version}) for ${classLabel || `Class #${run.school_class_id}`}`
          : ""
      }
      isSubmitting={isSubmitting}
      onClose={onCancel}
    >
      {run && (
        <form onSubmit={handleSubmit} className={styles.form}>
          <dl className={styles.contextGrid}>
            <div className={styles.contextRow}>
              <dt>
                <P12B className={styles.label}>School</P12B>
              </dt>
              <dd>
                <P14B className={styles.value}>
                  {schoolName || `School #${run.school_id}`}
                </P14B>
              </dd>
            </div>
            <div className={styles.contextRow}>
              <dt>
                <P12B className={styles.label}>Class</P12B>
              </dt>
              <dd>
                <P14B className={styles.value}>
                  {classLabel || `Class #${run.school_class_id}`}
                </P14B>
              </dd>
            </div>
            <div className={styles.contextRow}>
              <dt>
                <P12B className={styles.label}>Session &amp; Term</P12B>
              </dt>
              <dd>
                <P14B className={styles.value}>
                  {sessionName || `Session #${run.academic_session_id}`} •{" "}
                  {termName || `Term #${run.academic_term_id}`}
                </P14B>
              </dd>
            </div>
            <div className={styles.contextRow}>
              <dt>
                <P12B className={styles.label}>Run Version &amp; Status</P12B>
              </dt>
              <dd>
                <P14B className={styles.value}>
                  v{run.computation_version} • {run.status}
                </P14B>
              </dd>
            </div>
          </dl>

          <div className={styles.warningBox} role="note">
            <P14B className={styles.warningTitle}>
              Impact of Unlocking This Computation Run
            </P14B>
            <ul className={styles.warningList}>
              <li>
                <P12 className={styles.warningItem}>
                  Raw score entry will reopen for this class and academic term.
                </P12>
              </li>
              <li>
                <P12 className={styles.warningItem}>
                  A new result computation will be required after any score
                  changes—unlocking does not recompute results automatically.
                </P12>
              </li>
              <li>
                <P12 className={styles.warningItem}>
                  An unlocked run cannot be published until it is recomputed
                  (replacing this run as Superseded).
                </P12>
              </li>
              <li>
                <P12 className={styles.warningItem}>
                  Existing historical computation records remain subject to
                  backend lifecycle rules.
                </P12>
              </li>
            </ul>
          </div>

          <div className={styles.field}>
            <label htmlFor="unlock-run-reason-input">
              <P12B className={styles.label}>
                Unlock Reason (Optional)
              </P12B>
            </label>
            <textarea
              id="unlock-run-reason-input"
              rows={3}
              value={unlockReason}
              onChange={(e) => setUnlockReason(e.target.value)}
              disabled={isSubmitting}
              placeholder="Optional note explaining why score entry is being reopened..."
              className={styles.textarea}
            />
          </div>

          {error && <FormError variant="error" message={error} />}

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onCancel}
              className={styles.actionBtn}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Unlocking run..."
              className={styles.actionBtn}
            >
              Confirm Unlock
            </Button>
          </div>
        </form>
      )}
    </AcademicEntityModal>
  );
}

export default UnlockRunModal;
