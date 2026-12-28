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
import styles from "./AcademicSetupShell.module.css";

function AcademicSetupShell({
  authContext,
  sectionTitle = "Academic Setup",
  sectionDescription = "Configure your school’s academic calendar, terms, class structure, and subject catalog.",
  children,
}) {
  const dispatch = useDispatch();
  const [schoolChoices, setSchoolChoices] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsLoaded, setSchoolsLoaded] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");

  const {
    isSuperAdmin,
    canManageSessions,
    canManageClasses,
    canManageSubjects,
    canAccessAcademicSetup,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const tabs = [
    canManageSessions && {
      id: "sessions",
      label: "Academic Sessions",
      to: "/dashboard/academic/sessions",
    },
    canManageSessions && {
      id: "terms",
      label: "Academic Terms",
      to: "/dashboard/academic/terms",
    },
    canManageClasses && {
      id: "classes",
      label: "Classes & Arms",
      to: "/dashboard/academic/classes",
    },
    canManageSubjects && {
      id: "subjects",
      label: "Subjects",
      to: "/dashboard/academic/subjects",
    },
    canManageSubjects && {
      id: "subject-offerings",
      label: "Subject Offering",
      to: "/dashboard/academic/subject-offerings",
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
                <P12B className={styles.moduleBadgeText}>School Administration</P12B>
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
          <nav className={styles.tabBar} aria-label="Academic Setup sections">
            {tabs.map((tab) => (
              <NavLink
                key={tab.id}
                to={tab.to}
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

      {!canAccessAcademicSetup ? (
        <FormError
          variant="error"
          title="Academic setup permission required"
          message="Your role does not have permission to manage academic sessions, classes, or subjects for this school."
        />
      ) : isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-academic-school-heading"
        >
          <H4B id="select-academic-school-heading" className={styles.workspaceTitle}>
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN (no bound school), select the target
            school using the top bar selector or load your schools below to manage
            its academic calendar, classes, and subjects.
          </P14>

          {schoolsError && <FormError message={schoolsError} />}

          <div>
            <Button
              type="button"
              variant="primary"
              isLoading={loadingSchools}
              loadingText="Loading schools..."
              onClick={handleLoadWorkspaceSchools}
            >
              {schoolsLoaded ? "Reload Schools" : "Load My Schools"}
            </Button>
          </div>

          {schoolsLoaded && schoolChoices.length === 0 && (
            <FormError
              variant="warning"
              message="No schools are currently owned by your SUPER_ADMIN account."
            />
          )}

          {schoolChoices.length > 0 && (
            <div className={styles.schoolGrid}>
              {schoolChoices.map((school) => (
                <button
                  key={school.id}
                  type="button"
                  onClick={() => dispatch(setActiveSchool(school))}
                  className={styles.schoolChoice}
                >
                  <P14B className={styles.schoolChoiceName}>{school.name}</P14B>
                  <P12 className={styles.schoolChoiceEmail}>{school.email}</P12>
                </button>
              ))}
            </div>
          )}
        </section>
      ) : (
        children
      )}
    </div>
  );
}

export default AcademicSetupShell;
