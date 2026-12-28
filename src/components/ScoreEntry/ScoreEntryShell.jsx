import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, NavLink } from "react-router-dom";
import { normalizeApiError } from "../../api/apiClient";
import { getSchools } from "../../api/schoolsApi";
import { setActiveSchool } from "../../features/auth/authSlice";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ScoreEntryShell.module.css";

function ScoreEntryShell({
  authContext,
  sectionTitle = "Score Entry & Assessment",
  sectionDescription = "Load class score sheets, enter CA and Exam marks, inspect score audit history, and manage score entry suspensions.",
  backLink = null,
  showTabs = true,
  requireSchoolContext = true,
  children,
}) {
  const dispatch = useDispatch();
  const [schoolChoices, setSchoolChoices] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsLoaded, setSchoolsLoaded] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");

  const {
    isSuperAdmin,
    canAccessScoreSheetsPage,
    canManageSuspensions,
    canAccessScoreModule,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const tabs = [
    canAccessScoreSheetsPage && {
      id: "score-sheets",
      label: "Score Sheets & Entry",
      to: "/dashboard/scores",
      end: true,
    },
    canManageSuspensions && {
      id: "score-control",
      label: "Score Entry Control",
      to: "/dashboard/scores/control",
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
      <header
        className={`${styles.headerCard} ${
          !showTabs || tabs.length === 0 ? styles.headerCardCompact : ""
        }`}
      >
        {backLink && (
          <div className={styles.topRow}>
            <Link to={backLink.to} className={styles.backLink}>
              <span aria-hidden="true">←</span>
              <P12B className={styles.backLinkText}>{backLink.label}</P12B>
            </Link>
          </div>
        )}

        <div className={styles.headerTop}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>
                  Assessment & Grading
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

        {showTabs && tabs.length > 0 && (
          <nav
            className={styles.tabBar}
            aria-label="Score Entry sections"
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

      {!canAccessScoreModule ? (
        <FormError
          variant="error"
          title="Score assessment permission required"
          message="Your account does not hold permissions to view score sheets, enter scores, inspect score history, or manage score suspensions."
        />
      ) : requireSchoolContext && isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-score-school-heading"
        >
          <H4B
            id="select-score-school-heading"
            className={styles.workspaceTitle}
          >
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN without a bound school, select an
            owned school from the top navigation selector or choose one below to
            manage score entry controls.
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

export default ScoreEntryShell;
