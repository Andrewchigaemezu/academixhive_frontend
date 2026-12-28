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
import styles from "./ResultsShell.module.css";

function TabIcon({ id, className }) {
  if (id === "compute") {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <line x1="8" y1="11" x2="10" y2="11" />
        <line x1="14" y1="11" x2="16" y2="11" />
        <line x1="8" y1="16" x2="16" y2="16" />
      </svg>
    );
  }
  if (id === "runs") {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    );
  }
  if (id === "publish") {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 9.9-1" />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  );
}

function ResultsShell({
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
    isTeacherOnly,
    canComputeResults,
    canViewRuns,
    canManagePublishUnlock,
    canBlockResultAccess,
    canAccessResults,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const tabs = [
    canComputeResults && {
      id: "compute",
      label: "Compute Results",
    },
    canViewRuns && {
      id: "runs",
      label: "Computation Runs",
    },
    canManagePublishUnlock && {
      id: "publish",
      label: "Publish & Unlock",
    },
    canBlockResultAccess && {
      id: "access-block",
      label: "Result Access Blocking",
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
                  Results &amp; Computation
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
            <H2B className={styles.heading}>Results &amp; Computation</H2B>
            <P14 className={styles.subtitle}>
              Compute term results, inspect versioned computation runs, manage
              publication and score locks, and control student result access.
            </P14>
          </div>
        </div>

        {tabs.length > 0 && (
          <div
            role="tablist"
            aria-label="Results and Computation tabs"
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
                  id={`results-tab-${tab.id}`}
                  aria-controls={`results-panel-${tab.id}`}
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

      {!canAccessResults ? (
        <FormError
          variant="error"
          title="Results & Computation access restricted"
          message={
            isTeacherOnly
              ? "The administrative Results & Computation workspace is currently restricted to authorized school administrators."
              : "Your account does not hold the administrative permissions required to manage result computation, run lifecycle controls, or student result access."
          }
        />
      ) : isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-results-school-heading"
        >
          <H4B
            id="select-results-school-heading"
            className={styles.workspaceTitle}
          >
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN without a bound school, select an
            owned school from the top bar or load your schools below before
            accessing result computation runs and controls.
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

export default ResultsShell;

