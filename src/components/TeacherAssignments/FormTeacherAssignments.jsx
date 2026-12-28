import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import {
  AssignmentStatusBadge,
  PortfolioBadge,
} from "./AssignmentStatusBadge";
import FormTeacherAssignmentForm from "./FormTeacherAssignmentForm";
import styles from "./FormTeacherAssignments.module.css";

function FormTeacherAssignments({
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClass = null,
  teachers = [],
  filterTeacherId = "",
  statusFilter = "all",
  assignments = [],
  inspectedAssignment = null,
  errorMessage = "",
  teachersError = "",
  createError = "",
  isLoading = false,
  isRefreshing = false,
  isCreating = false,
  pendingAssignmentId = null,
  isInspecting = false,
  feedback = null,
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onFilterTeacherChange,
  onStatusFilterChange,
  onCreateAssignment,
  onInspectAssignment,
  onCloseInspection,
  onTogglePortfolio,
  onToggleActive,
  onRemoveAssignment,
  onRetry,
}) {
  const [confirmState, setConfirmState] = useState(null);

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeTerms = useMemo(
    () => (Array.isArray(terms) ? terms : []),
    [terms]
  );
  const safeClasses = useMemo(
    () => (Array.isArray(classes) ? classes : []),
    [classes]
  );
  const safeTeachers = useMemo(
    () => (Array.isArray(teachers) ? teachers : []),
    [teachers]
  );
  const activeTeachers = useMemo(
    () => safeTeachers.filter((t) => t?.is_active !== false),
    [safeTeachers]
  );

  const teacherById = useMemo(() => {
    const map = new Map();
    for (const t of safeTeachers) {
      map.set(t.id, t);
    }
    return map;
  }, [safeTeachers]);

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

  const safeAssignments = Array.isArray(assignments) ? assignments : [];

  function resolveTeacherDisplay(assignment) {
    const teacher = teacherById.get(assignment.teacher_id);
    if (!teacher) {
      return {
        name: "Assigned Teacher",
        inactiveNotice: false,
      };
    }
    return {
      name: teacher.full_name,
      inactiveNotice: teacher.is_active === false,
    };
  }

  function resolveClassDisplay(assignment) {
    if (assignment.class_name) {
      return assignment.class_name;
    }
    if (assignment.class?.class_name) {
      return assignment.class.class_name;
    }
    const cls = classById.get(assignment.school_class_id);
    return cls ? `${cls.level} ${cls.arm}` : "Class";
  }

  function resolveTermDisplay(assignment) {
    if (assignment.term_name) {
      return assignment.session_name
        ? `${assignment.term_name} (${assignment.session_name})`
        : assignment.term_name;
    }
    if (assignment.term?.name) {
      return `Term ${assignment.term.term_number} — ${assignment.term.name}`;
    }
    const term = termById.get(assignment.academic_term_id);
    return term ? `Term ${term.term_number} — ${term.name}` : "Academic Term";
  }

  async function handleConfirmAction() {
    if (!confirmState?.assignment?.id) {
      return;
    }

    const { type, assignment } = confirmState;
    let ok = false;

    if (type === "portfolio") {
      ok = await onTogglePortfolio(assignment);
    } else if (type === "status") {
      ok = await onToggleActive(assignment);
    } else if (type === "remove") {
      ok = await onRemoveAssignment(assignment);
    }

    if (ok !== false) {
      setConfirmState(null);
    }
  }

  if (!isLoading && !errorMessage && safeSessions.length === 0) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Create an Academic Session first</H4B>
        <P14 className={styles.emptyBody}>
          Form teacher assignments require an academic session, term, and class.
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

      <FormTeacherAssignmentForm
        sessions={safeSessions}
        selectedSession={selectedSession}
        terms={safeTerms}
        selectedTerm={selectedTerm}
        classes={safeClasses}
        selectedClass={selectedClass}
        activeTeachers={activeTeachers}
        isSubmitting={isCreating}
        apiError={createError}
        teachersError={teachersError}
        onSelectSession={onSelectSession}
        onSelectTerm={onSelectTerm}
        onSelectClass={onSelectClass}
        onSubmit={onCreateAssignment}
      />

      <section
        className={styles.directoryCard}
        aria-label="Form teacher assignments list"
      >
        <div className={styles.directoryHeader}>
          <div>
            <H4B className={styles.directoryTitle}>
              {filterTeacherId
                ? `Form Assignments for ${
                    teacherById.get(Number(filterTeacherId))?.full_name ||
                    "Selected Teacher"
                  }`
                : selectedClass && selectedTerm
                  ? `Form Teachers — ${selectedClass.level} ${selectedClass.arm} (${selectedTerm.name})`
                  : "Form Teacher Assignments"}
            </H4B>
            <P12 className={styles.directorySubtitle}>
              Backend does not support direct teacher reassignment on form
              teacher records; deactivate or remove an existing assignment and
              create a new one to change form teacher.
            </P12>
          </div>

          <div className={styles.filterControls}>
            <select
              aria-label="Filter form assignments by teacher"
              value={filterTeacherId}
              disabled={safeTeachers.length === 0}
              onChange={(e) => onFilterTeacherChange(e.target.value)}
              className={styles.inlineSelect}
            >
              <option value="">Scope: Selected Class & Term</option>
              {safeTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  By Teacher: {t.full_name}
                  {t.is_active === false ? " (Inactive)" : ""}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter form assignments by status"
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className={styles.inlineSelect}
            >
              <option value="all">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>

            <Button
              type="button"
              variant="secondary"
              isLoading={isRefreshing}
              loadingText="Refreshing..."
              onClick={onRetry}
              className={styles.refreshBtn}
            >
              Refresh
            </Button>
          </div>
        </div>

        {errorMessage ? (
          <div className={styles.errorBox}>
            <FormError
              variant="error"
              title="Unable to load form teacher assignments"
              message={errorMessage}
            />
          </div>
        ) : isLoading ? (
          <div className={styles.skeletonStack}>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </div>
        ) : !filterTeacherId && (!selectedClass?.id || !selectedTerm?.id) ? (
          <div className={styles.emptyBox}>
            <P14B className={styles.emptyBoxTitle}>
              Select a Class & Academic Term
            </P14B>
            <P14 className={styles.emptyBoxBody}>
              Choose both an academic term and class above, or filter by an
              individual teacher to view form teacher assignments.
            </P14>
          </div>
        ) : safeAssignments.length === 0 ? (
          <div className={styles.emptyBox}>
            <P14B className={styles.emptyBoxTitle}>
              No form teacher assignments found
            </P14B>
            <P14 className={styles.emptyBoxBody}>
              Use the assignment form above to assign an active teacher to this
              class and term.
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
                    <P12B className={styles.thLabel}>Class</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Academic Term</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thLabel}>Portfolio</P12B>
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
                  const teacherInfo = resolveTeacherDisplay(assignment);
                  const isActive = assignment.is_active !== false;
                  const isPending = pendingAssignmentId === assignment.id;

                  return (
                    <tr key={assignment.id} className={styles.row}>
                      <td>
                        <div className={styles.teacherCell}>
                          <P14B className={styles.teacherName}>
                            {teacherInfo.name}
                          </P14B>
                          {teacherInfo.inactiveNotice && (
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
                          {resolveClassDisplay(assignment)}
                        </P14>
                      </td>

                      <td>
                        <P14 className={styles.cellText}>
                          {resolveTermDisplay(assignment)}
                        </P14>
                      </td>

                      <td>
                        <PortfolioBadge
                          isPortfolio={Boolean(assignment.is_portfolio)}
                        />
                      </td>

                      <td>
                        <AssignmentStatusBadge isActive={isActive} />
                      </td>

                      <td className={styles.actionsCell}>
                        <div className={styles.actionGroup}>
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={isInspecting}
                            onClick={() => onInspectAssignment(assignment.id)}
                            className={styles.smallBtn}
                          >
                            Details
                          </Button>

                          <Button
                            type="button"
                            variant="secondary"
                            disabled={pendingAssignmentId !== null}
                            onClick={() =>
                              setConfirmState({ type: "portfolio", assignment })
                            }
                            className={styles.smallBtn}
                          >
                            {assignment.is_portfolio
                              ? "Remove Portfolio"
                              : "Set Portfolio"}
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
          aria-label="Form teacher assignment details"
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
                  {resolveTeacherDisplay(inspectedAssignment).name}
                </P14B>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Class</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailVal}>
                  {resolveClassDisplay(inspectedAssignment)}
                </P14>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Academic Term</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailVal}>
                  {resolveTermDisplay(inspectedAssignment)}
                </P14>
              </dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Portfolio</P12B>
              </dt>
              <dd>
                <PortfolioBadge
                  isPortfolio={Boolean(inspectedAssignment.is_portfolio)}
                />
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

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.type === "portfolio"
            ? confirmState.assignment?.is_portfolio
              ? "Remove portfolio responsibility?"
              : "Assign portfolio responsibility?"
            : confirmState?.type === "remove"
              ? "Remove form teacher assignment?"
              : confirmState?.assignment?.is_active !== false
                ? "Deactivate form teacher assignment?"
                : "Reactivate form teacher assignment?"
        }
        message={
          confirmState
            ? confirmState.type === "portfolio"
              ? confirmState.assignment?.is_portfolio
                ? "This removes lead portfolio responsibility from this form teacher while keeping them assigned."
                : "Sets this form teacher as the active portfolio teacher. Fails if another active portfolio teacher is already assigned to this class and term."
              : confirmState.type === "remove"
                ? "This performs a soft deletion (setting is_active to false) while preserving historical assignment records."
                : confirmState.assignment?.is_active !== false
                  ? "Deactivating this assignment stops active form teacher access for this class and term."
                  : "Reactivating revalidates that the teacher is active and checks portfolio uniqueness before restoring the assignment."
            : ""
        }
        confirmLabel={
          confirmState?.type === "remove"
            ? "Remove Assignment"
            : confirmState?.type === "portfolio"
              ? "Update Portfolio"
              : confirmState?.assignment?.is_active !== false
                ? "Deactivate"
                : "Reactivate"
        }
        confirmVariant={
          confirmState?.type === "remove" ||
          (confirmState?.type === "status" &&
            confirmState?.assignment?.is_active !== false)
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

export default FormTeacherAssignments;
