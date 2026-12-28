import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./OfferedSubjectsPane.module.css";

function OfferedSubjectsPane({
  selectedClass = null,
  offeredSubjects = [],
  inactiveOfferings = [],
  isDirty = false,
  isSaving = false,
  onMoveUp,
  onMoveDown,
  onRemoveSubject,
  onRestoreSubject,
  onSaveChanges,
  onDiscardChanges,
}) {
  return (
    <section
      className={styles.paneCard}
      aria-labelledby="offered-subjects-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="offered-subjects-heading" className={styles.title}>
            Offered to {selectedClass ? `${selectedClass.level} ${selectedClass.arm}` : "Class"}
          </H4B>
          <P12 className={styles.subtitle}>
            Ordered by display priority (1 = first on broadsheets & score entry).
          </P12>
        </div>

        <div className={styles.headerActions}>
          {isDirty && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={onDiscardChanges}
              className={styles.compactBtn}
            >
              Discard
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            disabled={!isDirty || isSaving}
            isLoading={isSaving}
            loadingText="Saving..."
            onClick={onSaveChanges}
            className={styles.compactBtn}
          >
            Save Offerings
          </Button>
        </div>
      </div>

      {offeredSubjects.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>No subjects currently offered</P14B>
          <P14 className={styles.emptyBody}>
            Select subjects from the school catalogue on the left to add them to this
            class and term.
          </P14>
        </div>
      ) : (
        <ol className={styles.offeredList}>
          {offeredSubjects.map((item, idx) => (
            <li key={item.subject_id} className={styles.offeredItem}>
              <div className={styles.itemLeft}>
                <span className={styles.orderPill}>
                  <P12B className={styles.orderText}>{idx + 1}</P12B>
                </span>
                <div className={styles.itemCopy}>
                  <div className={styles.itemNameRow}>
                    <P14B className={styles.subjectName}>
                      {item.subject_name}
                    </P14B>
                    {item.subject_code && (
                      <span className={styles.codePill}>
                        <P12 className={styles.codeText}>{item.subject_code}</P12>
                      </span>
                    )}
                  </div>
                  <P12 className={styles.itemMeta}>
                    {selectedClass ? `${selectedClass.level} ${selectedClass.arm}` : ""} •{" "}
                    {item.isNewInDraft ? "Staged to add" : "Active offering"}
                  </P12>
                </div>
              </div>

              <div className={styles.itemControls}>
                <button
                  type="button"
                  disabled={isSaving || idx === 0}
                  onClick={() => onMoveUp(idx)}
                  aria-label={`Move ${item.subject_name} up`}
                  className={styles.iconBtn}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={isSaving || idx === offeredSubjects.length - 1}
                  onClick={() => onMoveDown(idx)}
                  aria-label={`Move ${item.subject_name} down`}
                  className={styles.iconBtn}
                >
                  ↓
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => onRemoveSubject(item.subject_id)}
                  className={styles.removeBtn}
                >
                  <P12B className={styles.removeBtnText}>Remove</P12B>
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {inactiveOfferings.length > 0 && (
        <div className={styles.inactiveBlock}>
          <P12B className={styles.inactiveTitle}>
            Previously Offered (Inactive History)
          </P12B>
          <div className={styles.inactiveList}>
            {inactiveOfferings.map((item) => (
              <div key={item.id} className={styles.inactiveChip}>
                <P12 className={styles.inactiveName}>
                  {item.subject_name}
                  {item.subject_code ? ` (${item.subject_code})` : ""}
                </P12>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => onRestoreSubject(item.subject_id)}
                  className={styles.restoreBtn}
                >
                  <P12B className={styles.restoreBtnText}>Restore</P12B>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default OfferedSubjectsPane;
