import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { normalizeApiError } from "../../api/apiClient";
import { getSchools } from "../../api/schoolsApi";
import { setActiveSchool } from "../../features/auth/authSlice";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./StaffWorkspaceHeader.module.css";

function StaffWorkspaceHeader({
  authContext,
  title = "Staff Management",
  description = "View and manage staff accounts within the selected school workspace.",
  backLink = null,
  primaryAction = null,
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
    canAccessStaffModule,
    targetSchool,
    targetSchoolId,
  } = authContext;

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
        {backLink && (
          <div className={styles.topRow}>
            <Link to={backLink.to} className={styles.backLink}>
              <span aria-hidden="true">←</span>
              <P12B className={styles.backLinkText}>{backLink.label}</P12B>
            </Link>
          </div>
        )}

        <div className={styles.headerMain}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>Staff Administration</P12B>
              </span>
              {targetSchool?.name && (
                <span className={styles.schoolBadge}>
                  <P12B className={styles.schoolBadgeText}>
                    {targetSchool.name}
                  </P12B>
                </span>
              )}
            </div>
            <H2B className={styles.heading}>{title}</H2B>
            <P14 className={styles.subtitle}>{description}</P14>
          </div>

          {primaryAction && (
            <div className={styles.actionArea}>
              <Link to={primaryAction.to} className={styles.primaryActionLink}>
                <P12B className={styles.primaryActionText}>
                  {primaryAction.label}
                </P12B>
              </Link>
            </div>
          )}
        </div>
      </header>

      {!canAccessStaffModule ? (
        <FormError
          variant="error"
          title="Staff management permission required"
          message="Your role does not have permission to view, create, or manage staff accounts for this school."
        />
      ) : requireSchoolContext && isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-staff-school-heading"
        >
          <H4B id="select-staff-school-heading" className={styles.workspaceTitle}>
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN without a bound school, select a target
            school from the top navigation selector or pick one below to manage its
            staff directory and provisioning.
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

export default StaffWorkspaceHeader;
