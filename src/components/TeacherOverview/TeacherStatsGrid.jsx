import { H3B } from "../../utilities/H3";
import { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import styles from "./TeacherStatsGrid.module.css";

function TeacherStatsGrid({
  subjectAssignments = [],
  formAssignments = [],
  formClassStats = [],
  progressByOffering = {},
  suspensionByClassTerm = {},
  isLoading = false,
  isActivityLoading = false,
}) {
  const safeSubjects = Array.isArray(subjectAssignments)
    ? subjectAssignments
    : [];
  const safeForm = Array.isArray(formAssignments) ? formAssignments : [];
  const safeFormStats = Array.isArray(formClassStats) ? formClassStats : [];

  const distinctClassTerms = new Set();
  let openWindowsCount = 0;
  let suspendedWindowsCount = 0;
  for (const item of safeSubjects) {
    if (!item?.school_class_id || !item?.academic_term_id) {
      continue;
    }
    const key = `${item.school_class_id}:${item.academic_term_id}`;
    if (distinctClassTerms.has(key)) {
      continue;
    }
    distinctClassTerms.add(key);
    const status = suspensionByClassTerm[key];
    if (status && status.is_suspended === true) {
      suspendedWindowsCount += 1;
    } else if (status && status.is_suspended === false) {
      openWindowsCount += 1;
    }
  }

  let totalEnteredScores = 0;
  let totalExpectedScores = 0;
  let checkedOfferings = 0;
  for (const item of safeSubjects) {
    const prog = progressByOffering[item?.class_subject_offering_id];
    if (prog && prog.total !== null && prog.total !== undefined) {
      checkedOfferings += 1;
      totalEnteredScores += prog.entered || 0;
      totalExpectedScores += prog.total || 0;
    }
  }

  const totalFormStudents = safeFormStats.reduce(
    (sum, item) =>
      sum + (typeof item?.studentCount === "number" ? item.studentCount : 0),
    0
  );
  const hasKnownFormCounts = safeFormStats.some(
    (item) => typeof item?.studentCount === "number"
  );

  const cards = [
    {
      id: "subjects",
      label: "Assigned Subjects",
      value: safeSubjects.length,
      caption:
        safeSubjects.length > 0
          ? `Across ${distinctClassTerms.size || 1} class-term assignment(s)`
          : "No active subject assignments",
      toneClass: styles.tonePrimary,
      loading: isLoading,
    },
    {
      id: "scores",
      label: "Scores Entered",
      value:
        checkedOfferings > 0
          ? `${totalEnteredScores}/${totalExpectedScores}`
          : safeSubjects.length === 0
            ? "0/0"
            : "—",
      caption:
        checkedOfferings > 0
          ? `${Math.max(0, totalExpectedScores - totalEnteredScores)} student score(s) pending`
          : safeSubjects.length === 0
            ? "No score sheets assigned"
            : "Inspecting assigned score sheets",
      toneClass: styles.toneSupporting,
      loading: isLoading || isActivityLoading,
    },
    {
      id: "formClasses",
      label: "Form Classes",
      value: safeForm.length,
      caption:
        safeForm.length > 0
          ? hasKnownFormCounts
            ? `${totalFormStudents} active student(s) in assigned class(es)`
            : "Assigned as active form teacher"
          : "Subject teaching role only",
      toneClass: styles.toneSecondary,
      loading: isLoading,
    },
    {
      id: "windows",
      label: "Open Entry Windows",
      value:
        distinctClassTerms.size === 0
          ? 0
          : openWindowsCount + suspendedWindowsCount > 0
            ? openWindowsCount
            : "—",
      caption:
        distinctClassTerms.size === 0
          ? "No active subject windows"
          : openWindowsCount + suspendedWindowsCount > 0
            ? suspendedWindowsCount > 0
              ? `${suspendedWindowsCount} class-term(s) currently suspended`
              : "All checked class windows open"
            : "Checking class score-entry status",
      toneClass: styles.toneInfo,
      loading: isLoading || isActivityLoading,
    },
  ];

  return (
    <section aria-label="Teacher workload statistics">
      <div className={styles.grid}>
        {cards.map((card) => (
          <article key={card.id} className={styles.card}>
            <div className={styles.cardTop}>
              <P12B className={styles.cardLabel}>{card.label}</P12B>
              <span
                className={`${styles.toneDot} ${card.toneClass}`}
                aria-hidden="true"
              />
            </div>

            {card.loading ? (
              <div className={styles.skeletonValue} aria-hidden="true" />
            ) : (
              <H3B className={styles.cardValue}>{card.value}</H3B>
            )}

            <P14 className={styles.cardCaption}>{card.caption}</P14>
          </article>
        ))}
      </div>
    </section>
  );
}

export default TeacherStatsGrid;
