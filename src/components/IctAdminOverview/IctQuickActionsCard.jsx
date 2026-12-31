import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./IctQuickActionsCard.module.css";

function IctQuickActionsCard({
  permissions = [],
  onRefresh = null,
  isRefreshing = false,
}) {
  const permSet = new Set(permissions);
  const hasAny = (list) => list.some((perm) => permSet.has(perm));

  const actions = [
    {
      label: "Add Teacher Account",
      description: "Onboard a Teacher account (Teacher role only).",
      to: "/dashboard/staff/new",
      visible: hasAny(["create_users", "manage_users"]),
      emphasis: true,
    },
    {
      label: "Assign Form & Subject Teachers",
      description: "Assign Teachers to classes and subject offerings.",
      to: "/dashboard/teacher-assignments",
      visible: hasAny(["assign_form_teachers", "assign_subject_teachers"]),
      emphasis: true,
    },
    {
      label: "Register Student",
      description: "Enroll a new student and assign active term class.",
      to: "/dashboard/students/new",
      visible: hasAny(["create_students", "edit_students"]),
    },
    {
      label: "Manage Academic Structure",
      description: "Configure sessions, terms, classes, and subjects.",
      to: "/dashboard/academic",
      visible: hasAny([
        "manage_academic_sessions",
        "manage_classes",
        "manage_subjects",
      ]),
    },
    {
      label: "Class Subject Offerings",
      description: "Configure subjects offered per class for the active term.",
      to: "/dashboard/academic/subject-offerings",
      visible: hasAny(["manage_subjects", "manage_classes"]),
    },
    {
      label: "Result Configuration",
      description: "Maintain CA/Exam weights and grading scale.",
      to: "/dashboard/result-configuration",
      visible: hasAny(["manage_result_settings", "manage_psychomotor_skills"]),
    },
    {
      label: "Score Entry Controls",
      description: "Open or suspend teacher score-entry windows.",
      to: "/dashboard/scores/control",
      visible: hasAny(["manage_score_entry_suspension"]),
    },
    {
      label: "Results & Reports",
      description:
        "Inspect computed results and published reports (requires active Scratch Card coverage).",
      to: "/dashboard/results",
      visible: hasAny([
        "view_results",
        "manage_result_computation",
        "publish_results",
        "unpublish_results",
        "block_result_access",
      ]),
    },
    {
      label: "Student & Staff Directories",
      description: "Browse and manage existing school student & teacher profiles.",
      to: "/dashboard/students",
      visible: hasAny(["view_students", "edit_students", "move_students"]),
    },
  ].filter((item) => item.visible);

  return (
    <section
      className={styles.card}
      aria-labelledby="ict-quick-actions-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="ict-quick-actions-heading" className={styles.title}>
            ICT Operations &amp; Shortcuts
          </H4B>
          <P12 className={styles.subtitle}>
            School-scoped setup, roster, and result administration tools.
          </P12>
        </div>

        {typeof onRefresh === "function" && (
          <Button
            type="button"
            variant="secondary"
            onClick={onRefresh}
            isLoading={isRefreshing}
            loadingText="Refreshing..."
          >
            Refresh
          </Button>
        )}
      </div>

      {actions.length === 0 ? (
        <P12 className={styles.emptyNotice}>
          No administrative shortcuts are enabled for your current permission
          set.
        </P12>
      ) : (
        <div className={styles.grid}>
          {actions.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className={`${styles.actionCard} ${
                action.emphasis ? styles.actionCardEmphasis : ""
              }`}
            >
              <P14B className={styles.actionTitle}>{action.label}</P14B>
              <P12 className={styles.actionDescription}>
                {action.description}
              </P12>
              <P12B className={styles.actionCta}>Open →</P12B>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default IctQuickActionsCard;
