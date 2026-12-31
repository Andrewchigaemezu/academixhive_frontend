import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import styles from "./PrincipalStatsGrid.module.css";

function PrincipalStatsGrid({
  studentSummary = null,
  staffSummary = null,
  classes = [],
  classesAvailable = false,
  subjects = [],
  subjectsAvailable = false,
  runsSummary = null,
  runsAvailable = false,
  activeSession = null,
  activeTerm = null,
  isLoading = false,
}) {
  const safeClasses = Array.isArray(classes) ? classes : [];
  const safeSubjects = Array.isArray(subjects) ? subjects : [];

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
      id: "staff",
      label: "Teaching & ICT Staff",
      value: staffSummary ? staffSummary.activeTeachersCount : "—",
      caption: staffSummary
        ? `Active Teachers (${staffSummary.inactiveTeachersCount} inactive) • ${staffSummary.ictAdminCount} ICT Admin`
        : "Staff summary unavailable",
      toneClass: styles.toneSupporting,
    },
    {
      id: "academic",
      label: "Session Classes & Subjects",
      value: classesAvailable ? safeClasses.length : "—",
      caption: classesAvailable
        ? `${subjectsAvailable ? safeSubjects.length : "—"} subjects • ${activeSession?.name || "No session"}`
        : activeSession
          ? "Class count unavailable"
          : "No active academic session",
      toneClass: styles.toneSecondary,
    },
    {
      id: "results",
      label: "Published Runs (Active Term)",
      value: runsAvailable && runsSummary ? runsSummary.publishedCount : "—",
      caption:
        runsAvailable && runsSummary
          ? `${runsSummary.computedCount} computed • ${runsSummary.unlockedCount} unlocked${activeTerm?.name ? ` (${activeTerm.name})` : ""}`
          : "Computation summary unavailable",
      toneClass: styles.toneInfo,
    },
  ];

  return (
    <section aria-label="Principal school statistics">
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
            {card.id === "staff" && staffSummary && (
              <P12 className={styles.cardFootnote}>
                Total active school staff: {staffSummary.activeStaffCount}
              </P12>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default PrincipalStatsGrid;
