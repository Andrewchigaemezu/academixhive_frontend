import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import styles from "./IctAdminStatsGrid.module.css";

function IctAdminStatsGrid({
  studentSummary = null,
  staffSummary = null,
  classes = [],
  classesAvailable = false,
  subjects = [],
  subjectsAvailable = false,
  checklist = [],
  activeSession = null,
  isLoading = false,
}) {
  const safeClasses = Array.isArray(classes) ? classes : [];
  const safeSubjects = Array.isArray(subjects) ? subjects : [];
  const safeChecklist = Array.isArray(checklist) ? checklist : [];
  const completedSteps = safeChecklist.filter((item) => item?.ready).length;

  const cards = [
    {
      id: "students",
      label: "Active Students",
      value: studentSummary ? studentSummary.activeCount : "—",
      caption: studentSummary
        ? `${studentSummary.inactiveCount} inactive • ${studentSummary.totalCount} total records`
        : "Student summary unavailable",
      toneClass: styles.tonePrimary,
    },
    {
      id: "teachers",
      label: "Teaching Staff",
      value: staffSummary ? staffSummary.activeTeachersCount : "—",
      caption: staffSummary
        ? `${staffSummary.inactiveTeachersCount} inactive teacher accounts`
        : "Teacher count unavailable",
      footnote: "ICT Admin creates & manages Teacher accounts only",
      toneClass: styles.toneSupporting,
    },
    {
      id: "academic",
      label: "Session Classes & Subjects",
      value: classesAvailable ? safeClasses.length : "—",
      caption: classesAvailable
        ? `${subjectsAvailable ? safeSubjects.length : "—"} subjects • ${activeSession?.name || "No active session"}`
        : activeSession
          ? "Class summary unavailable"
          : "No active academic session",
      toneClass: styles.toneSecondary,
    },
    {
      id: "checklist",
      label: "Setup Readiness",
      value:
        safeChecklist.length > 0
          ? `${completedSteps}/${safeChecklist.length}`
          : "—",
      caption:
        safeChecklist.length > 0
          ? completedSteps === safeChecklist.length
            ? "Core school setup prerequisites ready"
            : `${safeChecklist.length - completedSteps} setup item(s) need attention`
          : "Checklist status unavailable",
      toneClass: styles.toneInfo,
    },
  ];

  return (
    <section aria-label="ICT Administrator school statistics">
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

            {isLoading ? (
              <div className={styles.skeletonValue} aria-hidden="true" />
            ) : (
              <H3B className={styles.cardValue}>{card.value}</H3B>
            )}

            <P14 className={styles.cardCaption}>{card.caption}</P14>
            {card.footnote && (
              <P12 className={styles.cardFootnote}>{card.footnote}</P12>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default IctAdminStatsGrid;
