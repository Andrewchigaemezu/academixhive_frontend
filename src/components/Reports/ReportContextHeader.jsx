import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { normalizeApiError } from "../../api/apiClient";
import {
  BROADSHEET_DETAIL_LEVELS,
  isReportCoverageBlockedError,
} from "../../api/reportsApi";
import { SCRATCH_CARD_PERMISSION } from "../../api/scratchCardsApi";
import { getSchools } from "../../api/schoolsApi";
import { setActiveSchool } from "../../features/auth/authSlice";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./ReportContextHeader.module.css";

function ReportContextHeader({
  reportType = "broadsheet",
  title,
  subtitle,
  badgeLabel,
  authContext,
  loaderAuthError = "",
  sessions = [],
  terms = [],
  classes = [],
  selectedSessionId = "",
  selectedTermId = "",
  selectedClassId = "",
  detailLevel = BROADSHEET_DETAIL_LEVELS.SUMMARY,
  showDetailLevelSelector = false,
  loadingMeta = false,
  metaError = "",
  isLoadingReport = false,
  exportLoadingFormat = "",
  exportError = null,
  hasReportData = false,
  reportError = "",
  reportErrorInfo = null,
  onSessionChange,
  onTermChange,
  onClassChange,
  onDetailLevelChange,
  onLoadReport,
  onExport,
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
    permissions = [],
    canViewBroadsheets,
    canViewMasterSheets,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const isAuthorizedForReport =
    reportType === "broadsheet" ? canViewBroadsheets : canViewMasterSheets;
  const canNavigateToScratchCards =
    isSuperAdmin && permissions.includes(SCRATCH_CARD_PERMISSION);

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

  const activeErrorInfo = reportErrorInfo || exportError;
  const activeErrorMessage =
    reportError || reportErrorInfo?.message || exportError?.message || "";
  const isCoverageBlocked = isReportCoverageBlockedError(activeErrorInfo);
  const coverage = activeErrorInfo?.coverage || null;

  const canQueryReport = Boolean(
    targetSchoolId && selectedTermId && selectedClassId
  );

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerTop}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>{badgeLabel}</P12B>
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
            <P14 className={styles.subtitle}>{subtitle}</P14>
          </div>

          {isAuthorizedForReport && targetSchoolId && canQueryReport && (
            <div className={styles.exportGroup}>
              <Button
                type="button"
                variant="secondary"
                disabled={isLoadingReport || Boolean(exportLoadingFormat)}
                isLoading={exportLoadingFormat === "xlsx"}
                loadingText="Exporting XLSX..."
                onClick={() => onExport?.("xlsx")}
                className={styles.exportBtn}
              >
                Export XLSX
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isLoadingReport || Boolean(exportLoadingFormat)}
                isLoading={exportLoadingFormat === "csv"}
                loadingText="Exporting CSV..."
                onClick={() => onExport?.("csv")}
                className={styles.exportBtn}
              >
                Export CSV
              </Button>
            </div>
          )}
        </div>
      </header>

      {loaderAuthError && (
        <FormError
          variant="error"
          title="Authentication verification error"
          message={loaderAuthError}
        />
      )}

      {!isAuthorizedForReport ? (
        <FormError
          variant="error"
          title={`${badgeLabel} access restricted`}
          message={
            isTeacherOnly
              ? `${badgeLabel} reporting is restricted to authorized school administrators (SUPER_ADMIN, PRINCIPAL, or ICT_ADMIN).`
              : `Your account does not hold the required permissions (${
                  reportType === "broadsheet"
                    ? "view_broadsheets + view_results"
                    : "view_master_sheets + view_results"
                }) to view ${badgeLabel} reports.`
          }
        />
      ) : isSuperAdmin && !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-report-school-heading"
        >
          <H4B
            id="select-report-school-heading"
            className={styles.workspaceTitle}
          >
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            As a platform-level SUPER_ADMIN without a bound school, explicitly
            choose an owned school from the top navigation switcher or load your
            schools below before viewing {badgeLabel} reports.
          </P14>

          {schoolsError && <FormError message={schoolsError} />}

          <div>
            <Button
              type="button"
              variant="primary"
              isLoading={loadingSchools}
              loadingText="Loading schools..."
              onClick={handleLoadWorkspaceSchools}
              className={styles.loadSchoolsBtn}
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
        <>
          <section
            className={styles.contextCard}
            aria-label="Academic context selection"
          >
            <div className={styles.contextGrid}>
              <div className={styles.field}>
                <label htmlFor={`${reportType}-session`} className={styles.label}>
                  <P12B className={styles.labelText}>Academic Session *</P12B>
                </label>
                <select
                  id={`${reportType}-session`}
                  value={selectedSessionId}
                  disabled={loadingMeta}
                  onChange={(event) => onSessionChange?.(event.target.value)}
                  className={styles.select}
                >
                  <option value="">Select academic session</option>
                  {sessions.map((session) => (
                    <option key={session.id} value={String(session.id)}>
                      {session.name}
                      {session.is_active ? " (Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor={`${reportType}-term`} className={styles.label}>
                  <P12B className={styles.labelText}>Academic Term *</P12B>
                </label>
                <select
                  id={`${reportType}-term`}
                  value={selectedTermId}
                  disabled={loadingMeta || !selectedSessionId}
                  onChange={(event) => onTermChange?.(event.target.value)}
                  className={styles.select}
                >
                  <option value="">
                    {selectedSessionId
                      ? "Select academic term"
                      : "Select session first"}
                  </option>
                  {terms.map((term) => (
                    <option key={term.id} value={String(term.id)}>
                      {term.name}
                      {term.is_active ? " (Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor={`${reportType}-class`} className={styles.label}>
                  <P12B className={styles.labelText}>Class *</P12B>
                </label>
                <select
                  id={`${reportType}-class`}
                  value={selectedClassId}
                  disabled={loadingMeta || !selectedSessionId}
                  onChange={(event) => onClassChange?.(event.target.value)}
                  className={styles.select}
                >
                  <option value="">
                    {selectedSessionId
                      ? "Select class"
                      : "Select session first"}
                  </option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={String(cls.id)}>
                      {`${cls.level || ""} ${cls.arm || ""}`.trim() ||
                        `Class #${cls.id}`}
                    </option>
                  ))}
                </select>
              </div>

              {showDetailLevelSelector && (
                <div className={styles.field}>
                  <label
                    htmlFor={`${reportType}-detail-level`}
                    className={styles.label}
                  >
                    <P12B className={styles.labelText}>Detail Level</P12B>
                  </label>
                  <select
                    id={`${reportType}-detail-level`}
                    value={detailLevel}
                    disabled={isLoadingReport}
                    onChange={(event) =>
                      onDetailLevelChange?.(event.target.value)
                    }
                    className={styles.select}
                  >
                    <option value={BROADSHEET_DETAIL_LEVELS.SUMMARY}>
                      Summary (Total &amp; Grade)
                    </option>
                    <option value={BROADSHEET_DETAIL_LEVELS.FULL}>
                      Full (CA, Exam, Total, Grade &amp; Remark)
                    </option>
                  </select>
                </div>
              )}

              <div className={styles.actionCell}>
                <Button
                  type="button"
                  variant="primary"
                  disabled={!canQueryReport || isLoadingReport}
                  isLoading={isLoadingReport}
                  loadingText="Loading..."
                  onClick={onLoadReport}
                  className={styles.refreshBtn}
                >
                  {hasReportData ? "Refresh Report" : `Load ${badgeLabel}`}
                </Button>
              </div>
            </div>

            {metaError && (
              <FormError
                variant="warning"
                title="Academic metadata issue"
                message={metaError}
              />
            )}
          </section>

          {isCoverageBlocked ? (
            <section
              className={styles.coverageCard}
              role="alert"
              aria-label="Scratch Card coverage required"
            >
              <FormError
                variant="error"
                title="Complete ACTIVE Scratch Card coverage required"
                message={
                  activeErrorMessage ||
                  "Access to this academic report is restricted until every computed student in the selected class, session, and term holds an ACTIVE Scratch Card. No role (including SUPER_ADMIN) is exempt."
                }
              />

              {coverage && (
                <div className={styles.coverageMetrics}>
                  <div className={styles.coverageChip}>
                    <P12 className={styles.coverageChipLabel}>
                      Students in Run
                    </P12>
                    <P14B className={styles.coverageChipValue}>
                      {coverage.total_students}
                    </P14B>
                  </div>
                  <div className={styles.coverageChip}>
                    <P12 className={styles.coverageChipLabel}>
                      Covered Active Cards
                    </P12>
                    <P14B className={styles.coverageChipValue}>
                      {coverage.covered_students}
                    </P14B>
                  </div>
                  <div
                    className={`${styles.coverageChip} ${styles.coverageChipDanger}`}
                  >
                    <P12 className={styles.coverageChipLabel}>
                      Missing Active Cards
                    </P12>
                    <P14B className={styles.coverageChipValueDanger}>
                      {coverage.missing_students}
                    </P14B>
                  </div>
                </div>
              )}

              <div className={styles.coverageActions}>
                {canNavigateToScratchCards ? (
                  <Link
                    to="/dashboard/scratch-cards"
                    className={styles.scratchCardsLink}
                  >
                    Generate Missing Scratch Cards →
                  </Link>
                ) : (
                  <P12 className={styles.coverageHint}>
                    Contact your owning platform SUPER_ADMIN to generate the
                    remaining Scratch Cards for this academic term before
                    retrying.
                  </P12>
                )}
              </div>
            </section>
          ) : activeErrorMessage ? (
            <div className={styles.errorBox}>
              <FormError
                variant="error"
                title={`Unable to load ${badgeLabel}`}
                message={activeErrorMessage}
              />
            </div>
          ) : null}

          {children}
        </>
      )}
    </div>
  );
}

export default ReportContextHeader;
