import { useState } from "react";
import { useDispatch } from "react-redux";
import { normalizeApiError } from "../../api/apiClient";
import { getSchools } from "../../api/schoolsApi";
import { setActiveSchool } from "../../features/auth/authSlice";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ResultConfigurationShell.module.css";

function TabIcon({ id, className }) {
  if (id === "weights") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20V10" />
        <path d="M18 20V4" />
        <path d="M6 20v-4" />
      </svg>
    );
  }
  if (id === "bands") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h18" />
        <path d="M3 12h18" />
        <path d="M3 18h18" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

function ResultConfigurationShell({
  authContext,
  activeTab,
  onSelectTab,
  children,
}) {
  const dispatch = useDispatch();
  const [schoolChoices, setSchoolChoices] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsLoaded, setSchoolsLoaded] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");

  const {
    isSuperAdmin,
    canManageResultSettings,
    canManagePsychomotorSkills,
    canAccessResultConfig,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const tabs = [
    canManageResultSettings && {
      id: "weights",
      label: "Assessment Weights",
    },
    canManageResultSettings && {
      id: "bands",
      label: "Grading Bands",
    },
    canManagePsychomotorSkills && {
      id: "skills",
      label: "Psychomotor Skills",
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
          tabs.length === 0 ? styles.headerCardCompact : ""
        }`}
      >
        <div className={styles.headerTop}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>
                  Assessment &amp; Grading Settings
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
            <H2B className={styles.heading}>Result Configuration</H2B>
            <P14 className={styles.subtitle}>
              Configure your school’s CA and Exam assessment weights, result
              grading scale, and psychomotor evaluation skill catalog.
            </P14>
          </div>
        </div>

        {tabs.length > 0 && (
          <div
            role="tablist"
            aria-label="Result Configuration tabs"
            className={styles.tabBar}
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  id={`result-config-tab-${tab.id}`}
                  aria-controls={`result-config-panel-${tab.id}`}
                  onClick={() => onSelectTab?.(tab.id)}
                  className={`${styles.tabButton} ${
                    isSelected ? styles.tabButtonActive : ""
                  }`}
                >
                  <TabIcon id={tab.id} className={styles.tabIcon} />
                  <P12B className={styles.tabText}>{tab.label}</P12B>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {!canAccessResultConfig ? (
        <FormError
          variant="error"
          title="Result configuration permission required"
          message="Your account does not hold manage_result_settings or manage_psychomotor_skills permission for this school."
        />
      ) : isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-result-config-school-heading"
        >
          <H4B
            id="select-result-config-school-heading"
            className={styles.workspaceTitle}
          >
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN without a bound school, select an
            owned school from the top bar or load your schools below to manage
            assessment weights, grading bands, and psychomotor skills.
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

export default ResultConfigurationShell;
