import { useState } from "react";
import { useDispatch } from "react-redux";
import { NavLink } from "react-router-dom";
import { normalizeApiError } from "../../api/apiClient";
import { getSchools } from "../../api/schoolsApi";
import { setActiveSchool } from "../../features/auth/authSlice";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./TeacherAssignmentsShell.module.css";

function TeacherAssignmentsShell({
  authContext,
  sectionTitle = "Teacher Assignments",
  sectionDescription = "Assign form teachers and subject teachers across academic terms and classes.",
  children,
}) {
  const dispatch = useDispatch();
  const [schoolChoices, setSchoolChoices] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsLoaded, setSchoolsLoaded] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");

  const {
    isSuperAdmin,
    canAssignFormTeachers,
    canAssignSubjectTeachers,
    canAccessTeacherAssignments,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const tabs = [
    canAccessTeacherAssignments && {
      id: "overview",
      label: "Assignment Overview",
      to: "/dashboard/teacher-assignments",
      end: true,
    },
    canAssignFormTeachers && {
      id: "form-teachers",
      label: "Form Teacher Assignments",
      to: "/dashboard/teacher-assignments/form-teachers",
    },
    canAssignSubjectTeachers && {
      id: "subject-teachers",
      label: "Subject Teacher Assignments",
      to: "/dashboard/teacher-assignments/subject-teachers",
    },
  ].filter(Boolean);

  async function handleLoadWorkspaceSchools() {
    if (loadingSchools) {
      return;
    }
    setLoadingSchools(true);
    setSchoolsError("");

    try {
      const list = await getSchools();
      setSchoolChoices(Array.isArray(list) ? list : []);
      setSchoolsLoaded(true);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSchoolsError(
        normalized.message || "Unable to load schools for workspace selection."
      );
    } finally {
      setLoadingSchools(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerTop}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>
                  Academic Operations
                </P12B>
              </span>
              {targetSchool?.name && (
                <span className={styles.schoolBadge}>
                  <P12B className={styles.schoolBadgeText}>
                    {targetSchool.name}
                  </P12B>
                </span>
              )}
            </div>
            <H2B className={styles.heading}>{sectionTitle}</H2B>
            <P14 className={styles.subtitle}>{sectionDescription}</P14>
          </div>
        </div>

        {tabs.length > 0 && (
          <nav
            className={styles.tabBar}
            aria-label="Teacher Assignments sections"
          >
            {tabs.map((tab) => (
              <NavLink
                key={tab.id}
                to={tab.to}
                end={Boolean(tab.end)}
                className={({ isActive }) =>
                  `${styles.tabLink} ${isActive ? styles.tabLinkActive : ""}`
                }
              >
                <P12B className={styles.tabText}>{tab.label}</P12B>
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {!canAccessTeacherAssignments ? (
        <FormError
          variant="error"
          title="Teacher assignment permission required"
          message="Your role does not hold assign_form_teachers or assign_subject_teachers permission for this school."
        />
      ) : isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-assignment-school-heading"
        >
          <H4B
            id="select-assignment-school-heading"
            className={styles.workspaceTitle}
          >
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN without a bound school, select a
            target school from the top navigation selector or load your schools
            below to view and manage teacher assignments.
          </P14>

          {schoolsError && <FormError message={schoolsError} />}

          <div>
            <Button
              type="button"
              variant="primary"
              isLoading={loadingSchools}
              loadingText="Loading schools..."
              onClick={handleLoadWorkspaceSchools}
              className={styles.loadBtn}
            >
              {schoolsLoaded ? "Refresh School List" : "Choose School Workspace"}
            </Button>
          </div>

          {schoolsLoaded && (
            <div className={styles.schoolGrid}>
              {schoolChoices.length === 0 ? (
                <P14 className={styles.emptySchoolText}>
                  No owned schools were found for this account.
                </P14>
              ) : (
                schoolChoices.map((school) => (
                  <button
                    key={school.id}
                    type="button"
                    onClick={() => dispatch(setActiveSchool(school))}
                    className={styles.schoolChoiceBtn}
                  >
                    <P14B className={styles.choiceName}>{school.name}</P14B>
                    <P12 className={styles.choiceMeta}>
                      {school.email || "No email"} •{" "}
                      {school.is_active === false ? "Inactive" : "Active"}
                    </P12>
                  </button>
                ))
              )}
            </div>
          )}
        </section>
      ) : (
        children
      )}
    </div>
  );
}

export default TeacherAssignmentsShell;
