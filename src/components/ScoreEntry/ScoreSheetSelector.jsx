import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ScoreSheetSelector.module.css";

function ScoreSheetSelector({
  isTeacher = false,
  sessions = [],
  selectedSessionId = "",
  terms = [],
  selectedTermId = "",
  classes = [],
  selectedClassId = "",
  offerings = [],
  selectedOfferingId = "",
  loadingInitial = false,
  loadingDependents = false,
  loadingOfferings = false,
  initialError = "",
  dependentsError = "",
  offeringsError = "",
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onSelectOffering,
  onRetryInitial,
}) {
  const hasAnySessions = sessions.length > 0;

  return (
    <section
      className={styles.card}
      aria-labelledby="score-sheet-selector-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.copy}>
          <div className={styles.titleRow}>
            <H4B id="score-sheet-selector-heading" className={styles.title}>
              Select Score Sheet Context
            </H4B>
            <span className={styles.scopeBadge}>
              <P12B className={styles.scopeBadgeText}>
                {isTeacher
                  ? "Assigned Subjects Only"
                  : "School Offerings (Read / Audit)"}
              </P12B>
            </span>
          </div>
          <P14 className={styles.subtitle}>
            {isTeacher
              ? "Choose an academic session, term, class, and subject from your active Subject Teacher assignments."
              : "Choose an academic session, term, class, and active subject offering to inspect the class score sheet."}
          </P14>
        </div>

        {typeof onRetryInitial === "function" && (
          <Button
            type="button"
            variant="secondary"
            isLoading={loadingInitial}
            loadingText="Loading..."
            onClick={onRetryInitial}
            className={styles.refreshBtn}
          >
            Refresh Options
          </Button>
        )}
      </div>

      {initialError && <FormError message={initialError} />}
      {dependentsError && <FormError message={dependentsError} />}
      {offeringsError && <FormError message={offeringsError} />}

      {!loadingInitial && !initialError && !hasAnySessions ? (
        <div className={styles.emptyBox}>
          <P12B className={styles.emptyTitle}>
            {isTeacher
              ? "No active subject teaching assignments"
              : "No academic sessions found"}
          </P12B>
          <P14 className={styles.emptyBody}>
            {isTeacher
              ? "You do not have any active Subject Teacher assignments yet. Ask your Principal or ICT Admin to assign your subject offerings before entering scores."
              : "Create an academic session, terms, classes, and subject offerings in Academic Setup before inspecting score sheets."}
          </P14>
        </div>
      ) : (
        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor="score-select-session" className={styles.label}>
              <P12B className={styles.labelText}>Academic Session</P12B>
            </label>
            <select
              id="score-select-session"
              value={selectedSessionId}
              disabled={loadingInitial || sessions.length === 0}
              onChange={(e) => onSelectSession?.(e.target.value)}
              className={styles.select}
            >
              <option value="">
                {loadingInitial ? "Loading sessions..." : "Select session..."}
              </option>
              {sessions.map((session) => (
                <option key={session.id} value={String(session.id)}>
                  {session.name}
                  {session.is_active ? " (Active)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="score-select-term" className={styles.label}>
              <P12B className={styles.labelText}>Academic Term</P12B>
            </label>
            <select
              id="score-select-term"
              value={selectedTermId}
              disabled={
                loadingInitial ||
                loadingDependents ||
                !selectedSessionId ||
                terms.length === 0
              }
              onChange={(e) => onSelectTerm?.(e.target.value)}
              className={styles.select}
            >
              <option value="">
                {loadingDependents
                  ? "Loading terms..."
                  : !selectedSessionId
                    ? "Select a session first"
                    : terms.length === 0
                      ? "No terms in session"
                      : "Select term..."}
              </option>
              {terms.map((term) => (
                <option key={term.id} value={String(term.id)}>
                  {term.name}
                  {term.is_active ? " (Active)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="score-select-class" className={styles.label}>
              <P12B className={styles.labelText}>Class & Arm</P12B>
            </label>
            <select
              id="score-select-class"
              value={selectedClassId}
              disabled={
                loadingInitial ||
                loadingDependents ||
                !selectedSessionId ||
                !selectedTermId ||
                classes.length === 0
              }
              onChange={(e) => onSelectClass?.(e.target.value)}
              className={styles.select}
            >
              <option value="">
                {loadingDependents
                  ? "Loading classes..."
                  : !selectedTermId
                    ? "Select a term first"
                    : classes.length === 0
                      ? "No classes available"
                      : "Select class..."}
              </option>
              {classes.map((cls) => (
                <option key={cls.id} value={String(cls.id)}>
                  {cls.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="score-select-offering" className={styles.label}>
              <P12B className={styles.labelText}>Subject Offering</P12B>
            </label>
            <select
              id="score-select-offering"
              value={selectedOfferingId}
              disabled={
                loadingInitial ||
                loadingOfferings ||
                !selectedClassId ||
                !selectedTermId ||
                offerings.length === 0
              }
              onChange={(e) => onSelectOffering?.(e.target.value)}
              className={styles.select}
            >
              <option value="">
                {loadingOfferings
                  ? "Loading offerings..."
                  : !selectedClassId
                    ? "Select a class first"
                    : offerings.length === 0
                      ? "No active subject offerings"
                      : "Select subject..."}
              </option>
              {offerings.map((offering) => (
                <option key={offering.id} value={String(offering.id)}>
                  {offering.subject_name}
                  {offering.subject_code ? ` (${offering.subject_code})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {!loadingOfferings &&
        selectedClassId &&
        selectedTermId &&
        offerings.length === 0 &&
        !offeringsError && (
          <P12 className={styles.hint}>
            No active subject offerings were found for the selected class and
            term.
          </P12>
        )}
    </section>
  );
}

export default ScoreSheetSelector;
