import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./TeacherFormClassesCard.module.css";

function TeacherFormClassesCard({
  formAssignments = [],
  formClassStats = [],
  permissions = [],
  isLoading = false,
}) {
  const safeForm = Array.isArray(formAssignments) ? formAssignments : [];
  const safeStats = Array.isArray(formClassStats) ? formClassStats : [];
  const permSet = new Set(permissions);
  const canViewScores =
    permSet.has("enter_scores") || permSet.has("view_score_sheets");

  const statsByKey = new Map();
  for (const entry of safeStats) {
    if (entry?.assignment_id) {
      statsByKey.set(`id:${entry.assignment_id}`, entry);
    }
    statsByKey.set(
      `pair:${entry.school_class_id}:${entry.academic_term_id}`,
      entry
    );
  }

  return (
    <section
      className={styles.card}
      aria-labelledby="teacher-form-classes-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="teacher-form-classes-heading" className={styles.title}>
            Form Class Responsibilities
          </H4B>
          <P12 className={styles.subtitle}>
            Classes where you are assigned as Form Teacher, with active student
            rosters and shortcuts.
          </P12>
        </div>
      </div>

      {isLoading ? (
        <div
          className={styles.skeletonList}
          aria-label="Loading form teacher assignments"
        >
          <div className={styles.skeletonItem} />
          <div className={styles.skeletonItem} />
        </div>
      ) : safeForm.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>
            No active form class assignments
          </P14B>
          <P14 className={styles.emptyBody}>
            You currently hold subject-teaching responsibilities only. Your
            subject score-entry tasks and assignments remain available.
          </P14>

          <div className={styles.shortcutsRow}>
            <Link to="/dashboard/my-assignments" className={styles.shortcutLink}>
              <P12B className={styles.shortcutLinkText}>
                My Teaching Assignments →
              </P12B>
            </Link>
            {canViewScores && (
              <Link to="/dashboard/scores" className={styles.shortcutLink}>
                <P12B className={styles.shortcutLinkText}>
                  Open Score Entry →
                </P12B>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.list}>
          {safeForm.map((fa) => {
            const stat =
              statsByKey.get(`id:${fa.assignment_id}`) ||
              statsByKey.get(
                `pair:${fa.school_class_id}:${fa.academic_term_id}`
              ) ||
              null;
            const previewStudents = Array.isArray(stat?.studentsPreview)
              ? stat.studentsPreview
              : [];

            return (
              <article
                key={fa.assignment_id || `${fa.school_class_id}:${fa.academic_term_id}`}
                className={styles.classCard}
              >
                <div className={styles.classHeader}>
                  <div>
                    <P14B className={styles.className}>{fa.class_name}</P14B>
                    <P12 className={styles.classMeta}>
                      {fa.session_name} • {fa.term_name}
                    </P12>
                  </div>
                  <span className={styles.countPill}>
                    <P12B className={styles.countPillText}>
                      {typeof stat?.studentCount === "number"
                        ? `${stat.studentCount} Student${stat.studentCount === 1 ? "" : "s"}`
                        : "Roster Unavailable"}
                    </P12B>
                  </span>
                </div>

                {previewStudents.length > 0 && (
                  <ul className={styles.studentList}>
                    {previewStudents.map((student) => (
                      <li key={student.id} className={styles.studentRow}>
                        <P12B className={styles.studentName}>
                          {student.full_name ||
                            `${student.surname || ""} ${student.first_name || ""}`.trim()}
                        </P12B>
                        <P12 className={styles.studentReg}>
                          {student.registration_number || "No Reg No."}
                        </P12>
                      </li>
                    ))}
                  </ul>
                )}

                <div className={styles.actionsRow}>
                  <Link
                    to={`/dashboard/my-classes/${fa.assignment_id}`}
                    className={styles.actionLink}
                  >
                    <P12B className={styles.actionLinkText}>
                      Open Class →
                    </P12B>
                  </Link>
                  <Link
                    to={`/dashboard/my-classes/${fa.assignment_id}/register`}
                    className={styles.secondaryLink}
                  >
                    <P12B className={styles.secondaryLinkText}>
                      Register Student →
                    </P12B>
                  </Link>
                  <Link
                    to="/dashboard/my-assignments"
                    className={styles.secondaryLink}
                  >
                    <P12B className={styles.secondaryLinkText}>
                      Assignment Details →
                    </P12B>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default TeacherFormClassesCard;
