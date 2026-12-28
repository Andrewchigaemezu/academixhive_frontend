import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import { AssignmentStatusBadge } from "./AssignmentStatusBadge";
import ReassignTeacherDialog from "./ReassignTeacherDialog";
import SubjectTeacherAssignmentForm from "./SubjectTeacherAssignmentForm";
import styles from "./SubjectTeacherAssignments.module.css";

function SubjectTeacherAssignments({
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClass = null,
  subjects = [],
  teachers = [],
  activeOfferings = [],
  loadingOfferings = false,
  offeringsError = "",
  filterClassId = "",
  filterSubjectId = "",
  filterTermId = "",
  filterTeacherId = "",
  filterStatus = "all",
  assignments = [],
  inspectedAssignment = null,
  errorMessage = "",
  teachersError = "",
  createError = "",
  reassignError = "",
  isLoading = false,
  isRefreshing = false,
  isCreating = false,
  pendingAssignmentId = null,
  isReassigning = false,
  feedback = null,
  onFormSessionChange,
  onFormTermChange,
  onFormClassChange,
  onFilterChange,
  onClearFilters,
  onCreateAssignment,
  onInspectAssignment,
  onCloseInspection,
  onReassignTeacher,
  onToggleActive,
  onRemoveAssignment,
  onRetry,
}) {
  const [confirmState, setConfirmState] = useState(null);
  const [reassignTarget, setReassignTarget] = useState(null);

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeTerms = useMemo(
    () => (Array.isArray(terms) ? terms : []),
    [terms]
  );
  const safeClasses = useMemo(
    () => (Array.isArray(classes) ? classes : []),
    [classes]
  );
  const safeSubjects = useMemo(
    () => (Array.isArray(subjects) ? subjects : []),
    [subjects]
  );
  const safeTeachers = useMemo(
    () => (Array.isArray(teachers) ? teachers : []),
    [teachers]
  );
  const activeTeachers = useMemo(
    () => safeTeachers.filter((t) => t?.is_active !== false),
    [safeTeachers]
  );
  const safeAssignments = Array.isArray(assignments) ? assignments : [];

  const teacherById = useMemo(() => {
    const map = new Map();
    for (const t of safeTeachers) {
      map.set(t.id, t);
    }
    return map;
  }, [safeTeachers]);

  const subjectById = useMemo(() => {
    const map = new Map();
    for (const s of safeSubjects) {
      map.set(s.id, s);
    }
    return map;
  }, [safeSubjects]);

  const classById = useMemo(() => {
    const map = new Map();
    for (const c of safeClasses) {
      map.set(c.id, c);
    }
    return map;
  }, [safeClasses]);

  const termById = useMemo(() => {
    const map = new Map();
    for (const t of safeTerms) {
      map.set(t.id, t);
    }
    return map;
  }, [safeTerms]);

  function resolveTeacher(assignment) {
    const teacher = teacherById.get(assignment?.teacher_id);
    if (!teacher) {
      return { name: "Assigned Teacher", inactive: false };
    }
    return {
      name: teacher.full_name,
      inactive: teacher.is_active === false,
    };
  }

  function resolveSubject(assignment) {
    const subject = subjectById.get(assignment?.subject_id);
    if (!subject) {
      return "Subject";
    }
    return subject.code ? `${subject.name} (${subject.code})` : subject.name;
  }

  function resolveClass(assignment) {
    const cls = classById.get(assignment?.school_class_id);
    return cls ? `${cls.level} ${cls.arm}` : "Class";
  }

  function resolveTerm(assignment) {
    const term = termById.get(assignment?.academic_term_id);
    return term ? `Term ${term.term_number} — ${term.name}` : "Academic Term";
  }

  async function handleConfirmAction() {
    if (!confirmState?.assignment?.id) {
      return;
    }

    const { type, assignment } = confirmState;
    const ok =
      type === "remove"
        ? await onRemoveAssignment(assignment)
        : await onToggleActive(assignment);

    if (ok !== false) {
      setConfirmState(null);
    }
  }

  async function handleConfirmReassign(assignmentId, newTeacherId) {
    const ok = await onReassignTeacher(assignmentId, newTeacherId);
    if (ok !== false) {
      setReassignTarget(null);
    }
  }

  if (!isLoading && !errorMessage && safeSessions.length === 0) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Create an Academic Session first</H4B>
        <P14 className={styles.emptyBody}>
          Subject teacher assignments require an academic session, term, class,
          and active subject offering.
        </P14>
        <Link to="/dashboard/academic/sessions" className={styles.ctaLink}>
          <P14B className={styles.ctaLinkText}>Go to Academic Sessions</P14B>
        </Link>
      </section>
    );
  }

  return (
    <div className={styles.container}>
      {feedback?.message && (
        <FormError
          variant={feedback.type === "success" ? "success" : "error"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      <SubjectTeacherAssignmentForm
        sessions={safeSessions}
        selectedSession={selectedSession}
        terms={safeTerms}
        selectedTerm={selectedTerm}
        classes={safeClasses}
        selectedClass={selectedClass}
        activeOfferings={activeOfferings}
        loadingOfferings={loadingOfferings}
        offeringsError={offeringsError}
        activeTeachers={activeTeachers}
        teachersError={teachersError}
        isSubmitting={isCreating}
        apiError={createError}
        onSelectSession={onFormSessionChange}
        onSelectTerm={onFormTermChange}
        onSelectClass={onFormClassChange}
        onSubmit={onCreateAssignment}
      />

      <section
        className={styles.directoryCard}
        aria-label="Subject teacher assignments list"
      >
        <div className={styles.directoryHeader}>
          <div>
            <H4B className={styles.directoryTitle}>
              Subject Teacher Assignments
            </H4B>
            <P12 className={styles.directorySubtitle}>
              Filter assignments by class, subject, term, teacher, and status.
              Reassigning creates a new active assignment while preserving the
              previous assignment as inactive history.
            </P12>
          </div>
          <div className={styles.headerActions}>
            <Button
              type="button"
              variant="ghost"
              onClick={onClearFilters}
              className={styles.smallBtn}
            >
              Reset Filters
            </Button>
            <Button
              type="button"
              variant="secondary"
              isLoading={isRefreshing}
              loadingText="Refreshing..."
              onClick={onRetry}
              className={styles.smallBtn}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className={styles.filterGrid}>
          <select
            aria-label="Filter by academic term"
            value={filterTermId}
            onChange={(e) => onFilterChange("termId", e.target.value)}
            className={styles.filterSelect}
          >
            <option value="">All Terms ({safeTerms.length})</option>
            {safeTerms.map((t) => (
              <option key={t.id} value={t.id}>
                Term {t.term_number} — {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by class"
            value={filterClassId}
            onChange={(e) => onFilterChange("classId", e.target.value)}
            className={styles.filterSelect}
          >
            <option value="">All Classes ({safeClasses.length})</option>
            {safeClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.level} {c.arm}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={filterSubjectId}
            onChange={(e) => onFilterChange("subjectId", e.target.value)}
            className={styles.filterSelect}
          >
            <option value="">All Subjects ({safeSubjects.length})</option>
            {safeSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.code ? ` (${s.code})` : ""}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by teacher"
            value={filterTeacherId}
            onChange={(e) => onFilterChange("teacherId", e.target.value)}
            className={styles.filterSelect}
          >
            <option value="">All Teachers ({safeTeachers.length})</option>
            {safeTeachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
                {t.is_active === false ? " (Inactive)" : ""}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by assignment status"
            value={filterStatus}
            onChange={(e) => onFilterChange("isActive", e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>

        {errorMessage ? (
          <div className={styles.errorBox}>
            <FormError
              variant="error"
              title="Unable to load subject teacher assignments"
              message={errorMessage}
            />
          </div>
        ) : isLoading ? (
          <div className={styles.skeletonStack}>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </div>
        ) : safeAssignments.length === 0 ? (
          <div className={styles.emptyBox}>
            <P14B className={styles.emptyBoxTitle}>
              No subject teacher assignments found
            </P14B>
            <P14 className={styles.emptyBoxBody}>
              No subject teacher records match your current filter selection.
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
                    <P12B className={styles.thLabel}>Subject</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Class</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Academic Term</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Status</P12B>
                  </th>
                  <th scope="col" className={styles.actionsHeader}>
                    <P12B className={styles.thLabel}>Actions</P12B>
                  </th>
                </tr>
              </thead>
              <tbody>
                {safeAssignments.map((assignment) => {
                  const teacherInfo = resolveTeacher(assignment);
                  const isActive = assignment.is_active !== false;
                  const isPending = pendingAssignmentId === assignment.id;

                  return (
                    <tr key={assignment.id} className={styles.row}>
                      <td>
                        <div className={styles.teacherCell}>
                          <P14B className={styles.teacherName}>
                            {teacherInfo.name}
                          </P14B>
                          {teacherInfo.inactive && (
                            <span className={styles.inactiveTeacherPill}>
                              <P12B className={styles.inactiveTeacherText}>
                                Teacher Inactive
                              </P12B>
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <P14 className={styles.cellText}>
                          {resolveSubject(assignment)}
                        </P14>
                      </td>

                      <td>
                        <P14 className={styles.cellText}>
                          {resolveClass(assignment)}
                        </P14>
                      </td>

                      <td>
                        <P14 className={styles.cellText}>
                          {resolveTerm(assignment)}
                        </P14>
                      </td>

                      <td>
                        <AssignmentStatusBadge isActive={isActive} />
                      </td>

                      <td className={styles.actionsCell}>
                        <div className={styles.actionGroup}>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onInspectAssignment(assignment.id)}
                            className={styles.smallBtn}
                          >
                            Details
                          </Button>

                          <Button
                            type="button"
                            variant="secondary"
                            disabled={
                              pendingAssignmentId !== null ||
                              activeTeachers.length === 0
                            }
                            onClick={() => setReassignTarget(assignment)}
                            className={styles.smallBtn}
                          >
                            Reassign
                          </Button>

                          <Button
                            type="button"
                            variant="secondary"
                            isLoading={isPending}
                            disabled={pendingAssignmentId !== null && !isPending}
                            onClick={() =>
                              setConfirmState({ type: "status", assignment })
                            }
                            className={styles.smallBtn}
                          >
                            {isActive ? "Deactivate" : "Reactivate"}
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            disabled={pendingAssignmentId !== null}
                            onClick={() =>
                              setConfirmState({ type: "remove", assignment })
                            }
                            className={styles.dangerLinkBtn}
                          >
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {inspectedAssignment && (
        <section
          className={styles.detailCard}
          aria-label="Subject teacher assignment details"
        >
          <div className={styles.detailHeader}>
            <H4B className={styles.detailTitle}>Assignment Details</H4B>
            <Button
              type="button"
              variant="ghost"
              onClick={onCloseInspection}
              className={styles.smallBtn}
            >
              Close
            </Button>
          </div>
          <dl className={styles.detailGrid}>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Teacher</P12B>
              </dt>
              <dd>
                <P14B className={styles.detailVal}>
                  {resolveTeacher(inspectedAssignment).name}
                </P14B>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Subject</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailVal}>
                  {resolveSubject(inspectedAssignment)}
                </P14>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Class</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailVal}>
                  {resolveClass(inspectedAssignment)}
                </P14>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Academic Term</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailVal}>
                  {resolveTerm(inspectedAssignment)}
                </P14>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Status</P12B>
              </dt>
              <dd>
                <AssignmentStatusBadge
                  isActive={inspectedAssignment.is_active !== false}
                />
              </dd>
            </div>
          </dl>
        </section>
      )}

      <ReassignTeacherDialog
        key={reassignTarget?.id || "closed"}
        isOpen={Boolean(reassignTarget)}
        assignment={reassignTarget}
        subjectLabel={reassignTarget ? resolveSubject(reassignTarget) : ""}
        classLabel={reassignTarget ? resolveClass(reassignTarget) : ""}
        termLabel={reassignTarget ? resolveTerm(reassignTarget) : ""}
        currentTeacherName={
          reassignTarget ? resolveTeacher(reassignTarget).name : ""
        }
        activeTeachers={activeTeachers}
        isSubmitting={isReassigning}
        apiError={reassignError}
        onConfirm={handleConfirmReassign}
        onCancel={() => {
          if (!isReassigning) {
            setReassignTarget(null);
          }
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.type === "remove"
            ? "Remove subject teacher assignment?"
            : confirmState?.assignment?.is_active !== false
              ? "Deactivate subject teacher assignment?"
              : "Reactivate subject teacher assignment?"
        }
        message={
          confirmState
            ? confirmState.type === "remove"
              ? "This performs a soft deletion (is_active set to false) while preserving historical assignment records."
              : confirmState.assignment?.is_active !== false
                ? "Deactivating this assignment removes active subject teaching access for this subject, class, and term."
                : "Reactivating validates that the teacher, subject, and class subject offering are active and no other teacher is currently assigned."
            : ""
        }
        confirmLabel={
          confirmState?.type === "remove"
            ? "Remove Assignment"
            : confirmState?.assignment?.is_active !== false
              ? "Deactivate"
              : "Reactivate"
        }
        confirmVariant={
          confirmState?.type === "remove" ||
          confirmState?.assignment?.is_active !== false
            ? "danger"
            : "primary"
        }
        isSubmitting={Boolean(
          confirmState?.assignment?.id &&
            pendingAssignmentId === confirmState.assignment.id
        )}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (pendingAssignmentId === null) {
            setConfirmState(null);
          }
        }}
      />
    </div>
  );
}

export default SubjectTeacherAssignments;
