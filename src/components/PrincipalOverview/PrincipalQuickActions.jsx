import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import P14B from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./PrincipalQuickActions.module.css";

function PrincipalQuickActions({
  permissions = [],
  onRefresh = null,
  isRefreshing = false,
}) {
  const permSet = new Set(permissions);
  const hasAny = (list) => list.some((p) => permSet.has(p));

  const links = [
    {
      to: "/dashboard/students",
      label: "Student Management",
      hint: "View student enrollments, placements, and records",
      allowed: hasAny(["view_students", "create_students", "edit_students", "move_students"]),
    },
    {
      to: "/dashboard/staff",
      label: "Staff Management",
      hint: "Manage ICT Admin and Teacher accounts in your school",
      allowed: hasAny(["view_users", "manage_users", "create_users"]),
    },
    {
      to: "/dashboard/academic",
      label: "Academic Setup",
      hint: "Manage academic sessions, terms, classes, and subjects",
      allowed: hasAny(["manage_academic_sessions", "manage_classes", "manage_subjects"]),
    },
    {
      to: "/dashboard/results",
      label: "Results & Computation",
      hint: "Review computation runs, publish results, and manage access locks",
      allowed: hasAny(["manage_result_computation", "view_results", "publish_results", "unpublish_results", "block_result_access"]),
    },
    {
      to: "/dashboard/broadsheet",
      label: "Class Broadsheet",
      hint: "Inspect summary & full broadsheet matrices (Scratch Card covered)",
      allowed: permSet.has("view_broadsheets") && permSet.has("view_results"),
    },
    {
      to: "/dashboard/mastersheet",
      label: "Class Master Sheet",
      hint: "Review full assessment ledgers and export spreadsheets",
      allowed: permSet.has("view_master_sheets") && permSet.has("view_results"),
    },
    {
      to: "/dashboard/scores/control",
      label: "Score Entry Control",
      hint: "Suspend or resume score entry globally or per class and term",
      allowed: permSet.has("manage_score_entry_suspension"),
    },
  ].filter((item) => item.allowed);

  return (
    <aside className={styles.card} aria-labelledby="principal-actions-heading">
      <div className={styles.header}>
        <H4B id="principal-actions-heading" className={styles.title}>
          Quick Actions
        </H4B>
        <P12 className={styles.subtitle}>
          School administration workflows permitted for your Principal account.
        </P12>
      </div>

      <div className={styles.actionList}>
        <Button
          type="button"
          variant="primary"
          fullWidth
          isLoading={isRefreshing}
          loadingText="Refreshing..."
          onClick={() => typeof onRefresh === "function" && onRefresh()}
          className={styles.refreshBtn}
        >
          Refresh School Overview
        </Button>

        {links.map((item) => (
          <Link key={item.to} to={item.to} className={styles.actionLink}>
            <div className={styles.actionCopy}>
              <P14B className={styles.actionLabel}>{item.label}</P14B>
              <P12 className={styles.actionHint}>{item.hint}</P12>
            </div>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
          </Link>
        ))}

        <Link to="/change-password" className={styles.actionLink}>
          <div className={styles.actionCopy}>
            <P14B className={styles.actionLabel}>Change Password</P14B>
            <P12 className={styles.actionHint}>
              Update your Principal login credentials
            </P12>
          </div>
          <span className={styles.arrow} aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </aside>
  );
}

export default PrincipalQuickActions;
