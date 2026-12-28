import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import P14B from "../../utilities/P14";
import styles from "./SubjectOfferingSummary.module.css";

function SubjectOfferingSummary({
  totalOffered = 0,
  selectedClass = null,
  selectedTerm = null,
  selectedSession = null,
  isDirty = false,
}) {
  return (
    <section
      className={styles.summaryGrid}
      aria-label="Subject offering summary"
    >
      <article className={styles.statCard}>
        <P12B className={styles.statLabel}>Subjects Offered</P12B>
        <div className={styles.valueRow}>
          <H3B className={styles.statValue}>{totalOffered}</H3B>
          {isDirty && (
            <span className={styles.dirtyPill}>
              <P12B className={styles.dirtyText}>Unsaved changes</P12B>
            </span>
          )}
        </div>
        <P12 className={styles.statHint}>Active in draft display order</P12>
      </article>

      <article className={styles.statCard}>
        <P12B className={styles.statLabel}>Target Class & Arm</P12B>
        <P14B className={styles.metaValue}>
          {selectedClass ? `${selectedClass.level} ${selectedClass.arm}` : "—"}
        </P14B>
        <P12 className={styles.statHint}>
          Session: {selectedSession?.name || "—"}
        </P12>
      </article>

      <article className={styles.statCard}>
        <P12B className={styles.statLabel}>Target Academic Term</P12B>
        <P14B className={styles.metaValue}>
          {selectedTerm
            ? `Term ${selectedTerm.term_number} (${selectedTerm.name})`
            : "—"}
        </P14B>
        <P12 className={styles.statHint}>
          {selectedTerm?.is_active ? "Currently active term" : "Selected term scope"}
        </P12>
      </article>
    </section>
  );
}

export default SubjectOfferingSummary;
