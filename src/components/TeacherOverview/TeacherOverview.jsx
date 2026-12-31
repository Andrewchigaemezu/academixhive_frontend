import { useEffect, useMemo, useRef, useState } from "react";
import { fetchTeacherSubjectActivity } from "../../api/dashboardApi";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import TeacherFormClassesCard from "./TeacherFormClassesCard";
import TeacherStatsGrid from "./TeacherStatsGrid";
import TeacherSubjectTasksCard from "./TeacherSubjectTasksCard";
import styles from "./TeacherOverview.module.css";

function TeacherOverview({
  user = null,
  permissions = [],
  dashboardData = null,
  isLoading = false,
  isRefreshing = false,
  onRetry = null,
}) {
  const data = dashboardData || {};
  const teacher = data.teacher || user || null;
  const school = data.school || user?.school || null;
  const schoolName =
    school?.name ||
    (user?.school_id ? `School #${user.school_id}` : "Assigned School");
  const displayName =
    teacher?.full_name || user?.full_name || user?.fullName || "Teacher";

  const formAssignments = Array.isArray(data.formAssignments)
    ? data.formAssignments
    : [];
  const subjectAssignments = useMemo(
    () => (Array.isArray(data.subjectAssignments) ? data.subjectAssignments : []),
    [data.subjectAssignments]
  );
  const formClassStats = Array.isArray(data.formClassStats)
    ? data.formClassStats
    : [];
  const academicContexts = Array.isArray(data.academicContexts)
    ? data.academicContexts
    : [];
  const warnings = Array.isArray(data.warnings) ? data.warnings : [];

  const permSet = new Set(permissions);
  const canCheckActivity =
    subjectAssignments.length > 0 &&
    Boolean(data.assignmentsAvailable) &&
    (permSet.has("view_score_sheets") || permSet.has("enter_scores"));

  const requestSeqRef = useRef(0);
  const [activityState, setActivityState] = useState({
    assignmentsKey: null,
    result: null,
    errorMessage: "",
  });

  useEffect(() => {
    if (!canCheckActivity) {
      return undefined;
    }

    requestSeqRef.current += 1;
    const seq = requestSeqRef.current;
    const controller = new AbortController();

    async function loadSecondaryActivity() {
      try {
        const result = await fetchTeacherSubjectActivity({
          subjectAssignments,
          permissions,
          signal: controller.signal,
        });
        if (controller.signal.aborted || requestSeqRef.current !== seq) {
          return;
        }
        if (result) {
          setActivityState({
            assignmentsKey: subjectAssignments,
            result,
            errorMessage: "",
          });
        }
      } catch (err) {
        if (controller.signal.aborted || requestSeqRef.current !== seq) {
          return;
        }
        setActivityState({
          assignmentsKey: subjectAssignments,
          result: null,
          errorMessage:
            err?.message || "Unable to load live score-sheet progress.",
        });
      }
    }

    loadSecondaryActivity();

    return () => {
      controller.abort();
    };
  }, [canCheckActivity, subjectAssignments, permissions]);

  const isActivityMatched = activityState.assignmentsKey === subjectAssignments;
  const isActivityLoading = canCheckActivity && !isActivityMatched;
  const activeActivity = isActivityMatched ? activityState.result : null;
  const activityError = isActivityMatched ? activityState.errorMessage : "";

  const progressByOffering = activeActivity?.progressByOffering || {};
  const suspensionByClassTerm = activeActivity?.suspensionByClassTerm || {};
  const truncatedOfferings = Boolean(activeActivity?.truncatedOfferings);

  const primaryContext = academicContexts[0] || null;
  const isFormTeacher = formAssignments.length > 0;

  return (
    <div className={styles.page}>
      <section
        className={styles.welcomeCard}
        aria-labelledby="teacher-welcome-heading"
      >
        <div className={styles.accentBar} aria-hidden="true" />
        <div className={styles.contentRow}>
          <div className={styles.copyBlock}>
            <div className={styles.badgeRow}>
              <span className={styles.roleBadge}>
                <P12B className={styles.roleBadgeText}>TEACHER</P12B>
              </span>
              {isFormTeacher && (
                <span className={styles.formBadge}>
                  <P12B className={styles.formBadgeText}>Form Teacher</P12B>
                </span>
              )}
              {primaryContext?.session_name && (
                <span className={styles.contextBadge}>
                  <P12 className={styles.contextBadgeText}>
                    Session: {primaryContext.session_name}
                  </P12>
                </span>
              )}
              {primaryContext?.term_name && (
                <span className={styles.contextBadge}>
                  <P12 className={styles.contextBadgeText}>
                    Term: {primaryContext.term_name}
                  </P12>
                </span>
              )}
            </div>

            <H2B id="teacher-welcome-heading" className={styles.heading}>
              Welcome back, {displayName}
            </H2B>

            <P14 className={styles.subtitle}>
              Review your assigned subject score sheets, track open or
              suspended entry windows, and manage your{" "}
              {isFormTeacher ? "form classes and teaching" : "subject teaching"}{" "}
              tasks for <strong>{schoolName}</strong>.
            </P14>
          </div>

          <div className={styles.metaColumn}>
            <div className={styles.metaBox}>
              <P12 className={styles.metaLabel}>School</P12>
              <P12B className={styles.metaValue}>{schoolName}</P12B>
            </div>
            <div className={styles.metaBox}>
              <P12 className={styles.metaLabel}>Teaching Load</P12>
              <P12B className={styles.metaValue}>
                {subjectAssignments.length} subject
                {subjectAssignments.length === 1 ? "" : "s"} •{" "}
                {formAssignments.length} form class
                {formAssignments.length === 1 ? "" : "es"}
              </P12B>
            </div>
            {data.generatedDateLabel && (
              <div className={styles.metaBox}>
                <P12 className={styles.metaLabel}>Today</P12>
                <P12B className={styles.metaValue}>
                  {data.generatedDateLabel}
                </P12B>
              </div>
            )}
          </div>
        </div>
      </section>

      {data.errorMessage && (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load teaching overview"
            message={data.errorMessage}
          />
          {typeof onRetry === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              isLoading={isRefreshing}
              loadingText="Retrying..."
              className={styles.retryButton}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {!data.errorMessage && warnings.length > 0 && (
        <FormError
          variant="warning"
          title="Some class roster metrics could not be loaded"
          message={warnings[0]}
        />
      )}

      {!data.errorMessage && activityError && (
        <FormError
          variant="warning"
          title="Live score-sheet activity could not be loaded"
          message={activityError}
        />
      )}

      <TeacherStatsGrid
        subjectAssignments={subjectAssignments}
        formAssignments={formAssignments}
        formClassStats={formClassStats}
        progressByOffering={progressByOffering}
        suspensionByClassTerm={suspensionByClassTerm}
        isLoading={isLoading}
        isActivityLoading={isActivityLoading}
      />

      <div className={styles.contentGrid}>
        <TeacherSubjectTasksCard
          subjectAssignments={subjectAssignments}
          progressByOffering={progressByOffering}
          suspensionByClassTerm={suspensionByClassTerm}
          truncatedOfferings={truncatedOfferings}
          permissions={permissions}
          isLoading={isLoading}
          isActivityLoading={isActivityLoading}
          onRefresh={onRetry}
          isRefreshing={isRefreshing}
        />

        <TeacherFormClassesCard
          formAssignments={formAssignments}
          formClassStats={formClassStats}
          permissions={permissions}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

export default TeacherOverview;
