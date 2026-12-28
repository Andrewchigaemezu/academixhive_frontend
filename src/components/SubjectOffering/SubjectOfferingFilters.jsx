import { ALLOWED_CLASS_LEVELS } from "../../api/academicSetupApi";
import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./SubjectOfferingFilters.module.css";

function SubjectOfferingFilters({
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClass = null,
  levelFilter = "",
  onSelectSession,
  onSelectTerm,
  onLevelFilterChange,
  onSelectClass,
  onRefresh,
  isRefreshing = false,
}) {
  const safeClasses = Array.isArray(classes) ? classes : [];
  const filteredClasses = levelFilter
    ? safeClasses.filter((cls) => cls?.level === levelFilter)
    : safeClasses;

  const availableLevels = ALLOWED_CLASS_LEVELS.filter((lvl) =>
    safeClasses.some((cls) => cls?.level === lvl)
  );

  return (
    <section
      className={styles.filterCard}
      aria-label="Subject offering scope selectors"
    >
      <div className={styles.selectorGrid}>
        <div className={styles.field}>
          <label htmlFor="offering-session-select" className={styles.label}>
            <P12B className={styles.labelText}>Academic Session</P12B>
          </label>
          <select
            id="offering-session-select"
            value={selectedSession?.id || ""}
            disabled={sessions.length === 0}
            onChange={(e) => onSelectSession(Number(e.target.value))}
            className={styles.select}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.is_active ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="offering-term-select" className={styles.label}>
            <P12B className={styles.labelText}>Academic Term</P12B>
          </label>
          <select
            id="offering-term-select"
            value={selectedTerm?.id || ""}
            disabled={terms.length === 0}
            onChange={(e) => onSelectTerm(Number(e.target.value))}
            className={styles.select}
          >
            {terms.length === 0 ? (
              <option value="">No terms in session</option>
            ) : (
              terms.map((t) => (
                <option key={t.id} value={t.id}>
                  Term {t.term_number} — {t.name}
                  {t.is_active ? " (Active)" : ""}
                </option>
              ))
            )}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="offering-level-select" className={styles.label}>
            <P12B className={styles.labelText}>Filter by Level</P12B>
          </label>
          <select
            id="offering-level-select"
            value={levelFilter}
            disabled={safeClasses.length === 0}
            onChange={(e) => onLevelFilterChange(e.target.value)}
            className={styles.select}
          >
            <option value="">All Levels ({safeClasses.length})</option>
            {availableLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="offering-class-select" className={styles.label}>
            <P12B className={styles.labelText}>Class & Arm</P12B>
          </label>
          <select
            id="offering-class-select"
            value={selectedClass?.id || ""}
            disabled={filteredClasses.length === 0}
            onChange={(e) => onSelectClass(Number(e.target.value))}
            className={styles.select}
          >
            {filteredClasses.length === 0 ? (
              <option value="">No matching classes</option>
            ) : (
              filteredClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.level} — {cls.arm}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <P12 className={styles.scopeNote}>
          Offerings are configured per Class & Arm (`{selectedClass ? `${selectedClass.level} ${selectedClass.arm}` : "none"}`) within each Academic Term. Each arm maintains its own term offering list.
        </P12>

        <Button
          type="button"
          variant="secondary"
          isLoading={isRefreshing}
          loadingText="Refreshing..."
          onClick={onRefresh}
          className={styles.refreshBtn}
        >
          Refresh
        </Button>
      </div>
    </section>
  );
}

export default SubjectOfferingFilters;
