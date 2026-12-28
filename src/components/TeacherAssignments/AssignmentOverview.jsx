import { useMemo } from "react";
import { Link } from "react-router-dom";
import { H3B } from "../../utilities/H3";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import { AssignmentStatusBadge } from "./AssignmentStatusBadge";
import styles from "./AssignmentOverview.module.css";

function AssignmentOverview({
  authContext,
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClassId = "",
  teachers = [],
  selectedTeacherId = "",
  statusFilter = "all",
  formAssignments = [],
  subjectAssignments = [],
  teachersNotice = "",
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onSelectTeacher,
  onSelectStatus,
  onClearFilters,
  onRefresh,
}) {
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeTerms = Array.isArray(terms) ? terms : [];
  const safeClasses = Array.isArray(classes) ? classes : [];
  const safeTeachers = useMemo(
    () => (Array.isArray(teachers) ? teachers : []),
    [teachers]
  );
  const safeForm = useMemo(
    () => (Array.isArray(formAssignments) ? formAssignments : []),
    [formAssignments]
  );
  const safeSubject = useMemo(
    () => (Array.isArray(subjectAssignments) ? subjectAssignments : []),
    [subjectAssignments]
  );

  const teacherById = useMemo(() => {
    const map = new Map();
    for (const t of safeTeachers) {
      map.set(t.id, t);
    }
    return map;
  }, [safeTeachers]);

  const activeFormCount = safeForm.filter((a) => a?.is_active !== false).length;
  const inactiveFormCount = safeForm.filter(
    (a) => a?.is_active === false
  ).length;
  const activeSubjectCount = safeSubject.filter(
    (a) => a?.is_active !== false
  ).length;
  const inactiveSubjectCount = safeSubject.filter(
    (a) => a?.is_active === false
  ).length;

  const teacherSummaryRows = useMemo(() => {
    const map = new Map();

    function ensureRow(teacherId) {
      if (!map.has(teacherId)) {
        const teacher = teacherById.get(teacherId);
        map.set(teacherId, {
          teacherId,
          fullName: teacher?.full_name || "Assigned Teacher",
          email: teacher?.email || "",
          isTeacherActive: teacher ? teacher.is_active !== false : null,
          activeForm: 0,
          inactiveForm: 0,
          activeSubject: 0,
          inactiveSubject: 0,
        });
      }
      return map.get(teacherId);
    }

    for (const a of safeForm) {
      const row = ensureRow(a.teacher_id);
      if (a?.is_active === false) {
        row.inactiveForm += 1;
      } else {
        row.activeForm += 1;
      }
    }

    for (const a of safeSubject) {
      const row = ensureRow(a.teacher_id);
      if (a?.is_active === false) {
        row.inactiveSubject += 1;
      } else {
        row.activeSubject += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName)
    );
  }, [safeForm, safeSubject, teacherById]);

  const hasFilters =
    Boolean(selectedClassId) ||
    Boolean(selectedTeacherId) ||
    statusFilter !== "all";

  if (!isLoading && !errorMessage && safeSessions.length === 0) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Create an Academic Session first</H4B>
        <P14 className={styles.emptyBody}>
          Teacher assignments depend on academic sessions, terms, and classes.
          Configure an academic session first.
        </P14>
        <Link to="/dashboard/academic/sessions" className={styles.ctaLink}>
          <P14B className={styles.ctaLinkText}>Go to Academic Sessions</P14B>
        </Link>
      </section>
    );
  }

  return (
    <div className={styles.container}>
      {teachersNotice && (
        <FormError
          variant="warning"
          title="Teacher directory notice"
          message={teachersNotice}
        />
      )}

      {errorMessage && (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load assignment overview"
            message={errorMessage}
          />
          <div>
            <Button
              type="button"
              variant="secondary"
              isLoading={isRefreshing}
              loadingText="Retrying..."
              onClick={onRefresh}
              className={styles.retryBtn}
            >
              Retry
            </Button>
          </div>
        </div>
      )}

      <section
        className={styles.filterCard}
        aria-label="Assignment overview filters"
      >
        <div className={styles.filterGrid}>
          <div className={styles.field}>
            <label htmlFor="overview-session-select" className={styles.label}>
              <P12B className={styles.labelText}>Academic Session</P12B>
            </label>
            <select
              id="overview-session-select"
              value={selectedSession?.id || ""}
              disabled={safeSessions.length === 0}
              onChange={(e) => onSelectSession(e.target.value)}
              className={styles.select}
            >
              {safeSessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.is_active ? " (Active)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="overview-term-select" className={styles.label}>
              <P12B className={styles.labelText}>Academic Term</P12B>
            </label>
            <select
              id="overview-term-select"
              value={selectedTerm?.id || ""}
              disabled={safeTerms.length === 0}
              onChange={(e) => onSelectTerm(e.target.value)}
              className={styles.select}
            >
              {safeTerms.length === 0 ? (
                <option value="">No terms configured</option>
              ) : (
                safeTerms.map((t) => (
                  <option key={t.id} value={t.id}>
                    Term {t.term_number} — {t.name}
                    {t.is_active ? " (Active)" : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="overview-class-select" className={styles.label}>
              <P12B className={styles.labelText}>Class & Arm</P12B>
            </label>
            <select
              id="overview-class-select"
              value={selectedClassId}
              disabled={safeClasses.length === 0}
              onChange={(e) => onSelectClass(e.target.value)}
              className={styles.select}
            >
              <option value="">All Classes ({safeClasses.length})</option>
              {safeClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.level} {c.arm}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="overview-teacher-select" className={styles.label}>
              <P12B className={styles.labelText}>Teacher</P12B>
            </label>
            <select
              id="overview-teacher-select"
              value={selectedTeacherId}
              disabled={safeTeachers.length === 0}
              onChange={(e) => onSelectTeacher(e.target.value)}
              className={styles.select}
            >
              <option value="">All Teachers ({safeTeachers.length})</option>
              {safeTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                  {t.is_active === false ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="overview-status-select" className={styles.label}>
              <P12B className={styles.labelText}>Status</P12B>
            </label>
            <select
              id="overview-status-select"
              value={statusFilter}
              onChange={(e) => onSelectStatus(e.target.value)}
              className={styles.select}
            >
              <option value="all">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
          </div>
        </div>

        <div className={styles.filterFooter}>
          <P12 className={styles.scopeNote}>
            Showing assignments for{" "}
            {selectedTerm
              ? `Term ${selectedTerm.term_number} (${selectedTerm.name})`
              : "the selected session"}
            {selectedSession ? ` • ${selectedSession.name}` : ""}.
          </P12>
          <div className={styles.filterActions}>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                onClick={onClearFilters}
                className={styles.compactBtn}
              >
                Reset Filters
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              isLoading={isRefreshing}
              loadingText="Refreshing..."
              onClick={onRefresh}
              className={styles.compactBtn}
            >
              Refresh
            </Button>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className={styles.skeletonGrid} aria-label="Loading assignment overview">
          <div className={styles.skeletonCard} />
          <div className={styles.skeletonCard} />
          <div className={styles.skeletonCard} />
        </div>
      ) : (
        <>
          <section
            className={styles.statsGrid}
            aria-label="Teacher assignment summary counts"
          >
            {authContext?.canAssignFormTeachers && (
              <article className={styles.statCard}>
                <P12B className={styles.statLabel}>
                  Active Form Teacher Assignments
                </P12B>
                <H3B className={styles.statValue}>{activeFormCount}</H3B>
                <P12 className={styles.statHint}>
                  Inactive in scope: {inactiveFormCount}
                </P12>
              </article>
            )}

            {authContext?.canAssignSubjectTeachers && (
              <article className={styles.statCard}>
                <P12B className={styles.statLabel}>
                  Active Subject Teacher Assignments
                </P12B>
                <H3B className={styles.statValue}>{activeSubjectCount}</H3B>
                <P12 className={styles.statHint}>
                  Inactive in scope: {inactiveSubjectCount}
                </P12>
              </article>
            )}

            <article className={styles.statCard}>
              <P12B className={styles.statLabel}>Inactive Assignments</P12B>
              <H3B className={styles.statValue}>
                {inactiveFormCount + inactiveSubjectCount}
              </H3B>
              <P12 className={styles.statHint}>
                Historical / closed records in selected scope
              </P12>
            </article>

            <article className={styles.statCard}>
              <P12B className={styles.statLabel}>Assigned Teachers</P12B>
              <H3B className={styles.statValue}>
                {teacherSummaryRows.length}
              </H3B>
              <P12 className={styles.statHint}>
                Distinct teachers across returned assignments
              </P12>
            </article>
          </section>

          <section
            className={styles.quickGrid}
            aria-label="Quick navigation to assignment workflows"
          >
            {authContext?.canAssignFormTeachers && (
              <div className={styles.quickCard}>
                <div className={styles.quickCopy}>
                  <H4B className={styles.quickTitle}>
                    Form Teacher Assignments
                  </H4B>
                  <P14 className={styles.quickDesc}>
                    Assign teachers to classes per term, configure portfolio
                    responsibility, and manage assignment status.
                  </P14>
                </div>
                <Link
                  to="/dashboard/teacher-assignments/form-teachers"
                  className={styles.quickBtn}
                >
                  <P12B className={styles.quickBtnText}>
                    Manage Form Teachers →
                  </P12B>
                </Link>
              </div>
            )}

            {authContext?.canAssignSubjectTeachers && (
              <div className={styles.quickCard}>
                <div className={styles.quickCopy}>
                  <H4B className={styles.quickTitle}>
                    Subject Teacher Assignments
                  </H4B>
                  <P14 className={styles.quickDesc}>
                    Assign active teachers to active class subject offerings,
                    reassign teachers cleanly, and manage status.
                  </P14>
                </div>
                <Link
                  to="/dashboard/teacher-assignments/subject-teachers"
                  className={styles.quickBtn}
                >
                  <P12B className={styles.quickBtnText}>
                    Manage Subject Teachers →
                  </P12B>
                </Link>
              </div>
            )}
          </section>

          <section
            className={styles.tableCard}
            aria-label="Summary of assigned teachers"
          >
            <div className={styles.tableHeader}>
              <div>
                <H4B className={styles.tableTitle}>
                  Assigned Teachers Summary
                </H4B>
                <P12 className={styles.tableSubtitle}>
                  Counts derived directly from the active and inactive assignment
                  records returned for the current scope.
                </P12>
              </div>
            </div>

            {teacherSummaryRows.length === 0 ? (
              <div className={styles.emptyBox}>
                <P14B className={styles.emptyBoxTitle}>
                  No assignments found for this selection
                </P14B>
                <P14 className={styles.emptyBoxBody}>
                  {selectedTerm
                    ? "Create form teacher or subject teacher assignments using the quick links above, or broaden your filters."
                    : "Configure at least one academic term inside this session before viewing or creating assignments."}
                </P14>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Teacher</P12B>
                      </th>
                      <th scope="col">
                        <P12B className={styles.thLabel}>Account Status</P12B>
                      </th>
                      {authContext?.canAssignFormTeachers && (
                        <th scope="col">
                          <P12B className={styles.thLabel}>
                            Active Form Assignments
                          </P12B>
                        </th>
                      )}
                      {authContext?.canAssignSubjectTeachers && (
                        <th scope="col">
                          <P12B className={styles.thLabel}>
                            Active Subject Assignments
                          </P12B>
                        </th>
                      )}
                      <th scope="col">
                        <P12B className={styles.thLabel}>Inactive Records</P12B>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacherSummaryRows.map((row) => (
                      <tr key={row.teacherId} className={styles.row}>
                        <td>
                          <div className={styles.teacherCell}>
                            <P14B className={styles.teacherName}>
                              {row.fullName}
                            </P14B>
                            {row.email && (
                              <P12 className={styles.teacherEmail}>
                                {row.email}
                              </P12>
                            )}
                          </div>
                        </td>
                        <td>
                          {row.isTeacherActive === null ? (
                            <P12 className={styles.unknownStatus}>—</P12>
                          ) : (
                            <AssignmentStatusBadge
                              isActive={row.isTeacherActive}
                            />
                          )}
                        </td>
                        {authContext?.canAssignFormTeachers && (
                          <td>
                            <P14B className={styles.countText}>
                              {row.activeForm}
                            </P14B>
                          </td>
                        )}
                        {authContext?.canAssignSubjectTeachers && (
                          <td>
                            <P14B className={styles.countText}>
                              {row.activeSubject}
                            </P14B>
                          </td>
                        )}
                        <td>
                          <P14 className={styles.mutedCount}>
                            {row.inactiveForm + row.inactiveSubject}
                          </P14>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default AssignmentOverview;
