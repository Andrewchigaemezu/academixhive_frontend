import { useMemo, useState } from "react";
import { formatStudentFullName } from "../../api/studentsApi";
import P12 from "../../utilities/P12";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import BulkStudentActions from "./BulkStudentActions";
import StudentFilters from "./StudentFilters";
import StudentTable from "./StudentTable";
import styles from "./StudentDirectory.module.css";

function matchesStudentSearch(student, query = "") {
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!q) {
    return true;
  }

  const fields = [
    student?.registration_number,
    student?.surname,
    student?.first_name,
    student?.other_name,
    formatStudentFullName(student),
  ]
    .filter(Boolean)
    .map((val) => String(val).toLowerCase());

  return fields.some((field) => field.includes(q));
}

function StudentDirectory({
  authContext,
  students = [],
  sessions = [],
  selectedSessionId = "",
  terms = [],
  selectedTermId = "",
  classes = [],
  selectedClassId = "",
  statusFilter = "true",
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  pendingStudentId = null,
  isBulkMutating = false,
  feedback = null,
  onSessionChange,
  onTermChange,
  onClassChange,
  onStatusChange,
  onClearServerFilters,
  onToggleSingleStatus,
  onBulkDeactivate,
  onBulkReactivate,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
  );

  const filteredStudents = useMemo(
    () => safeStudents.filter((s) => matchesStudentSearch(s, searchQuery)),
    [safeStudents, searchQuery]
  );

  const visibleIdSet = useMemo(
    () => new Set(filteredStudents.map((s) => s.id)),
    [filteredStudents]
  );

  const effectiveSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleIdSet.has(id)),
    [selectedIds, visibleIdSet]
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(selectedSessionId) ||
    Boolean(selectedTermId) ||
    Boolean(selectedClassId) ||
    statusFilter !== "true";

  function handleToggleSelect(studentId) {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  }

  function handleToggleSelectAll(displayedStudents) {
    const displayedIds = displayedStudents.map((s) => s.id);
    const allSelected =
      displayedIds.length > 0 &&
      displayedIds.every((id) => effectiveSelectedIds.includes(id));

    if (allSelected) {
      const drop = new Set(displayedIds);
      setSelectedIds((prev) => prev.filter((id) => !drop.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...effectiveSelectedIds, ...displayedIds])));
    }
  }

  function handleClearAllFilters() {
    setSearchQuery("");
    if (typeof onClearServerFilters === "function") {
      onClearServerFilters();
    }
  }

  async function handleConfirm() {
    if (!confirmState) {
      return;
    }

    if (confirmState.type === "single" && confirmState.student) {
      const ok = await onToggleSingleStatus(confirmState.student);
      if (ok !== false) {
        setConfirmState(null);
      }
      return;
    }

    if (confirmState.type === "bulk-deactivate") {
      const ok = await onBulkDeactivate(effectiveSelectedIds);
      if (ok !== false) {
        setSelectedIds([]);
        setConfirmState(null);
      }
      return;
    }

    if (confirmState.type === "bulk-reactivate") {
      const ok = await onBulkReactivate(effectiveSelectedIds);
      if (ok !== false) {
        setSelectedIds([]);
        setConfirmState(null);
      }
    }
  }

  const isBusy = pendingStudentId !== null || isBulkMutating;

  return (
    <div className={styles.container}>
      {feedback?.message && (
        <FormError
          variant={feedback.type === "success" ? "success" : "error"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      {authContext?.isTeacherOnly && (
        <div className={styles.scopeNotice}>
          <P12 className={styles.scopeNoticeText}>
            Form Teacher view: Student listing and editing apply strictly to
            active students in your assigned class and term.
          </P12>
        </div>
      )}

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load student directory"
            message={errorMessage}
          />
          <div>
            <Button
              type="button"
              variant="secondary"
              isLoading={isRefreshing}
              loadingText="Retrying..."
              onClick={onRetry}
              className={styles.retryBtn}
            >
              Retry
            </Button>
          </div>
        </div>
      ) : (
        <>
          <StudentFilters
            authContext={authContext}
            searchQuery={searchQuery}
            sessions={sessions}
            selectedSessionId={selectedSessionId}
            terms={terms}
            selectedTermId={selectedTermId}
            classes={classes}
            selectedClassId={selectedClassId}
            statusFilter={statusFilter}
            totalCount={safeStudents.length}
            filteredCount={filteredStudents.length}
            onSearchChange={setSearchQuery}
            onSessionChange={onSessionChange}
            onTermChange={onTermChange}
            onClassChange={onClassChange}
            onStatusChange={onStatusChange}
            onClearFilters={handleClearAllFilters}
            onRefresh={onRetry}
            isRefreshing={isRefreshing}
          />

          {authContext?.canManageStudentStatus && (
            <BulkStudentActions
              selectedCount={effectiveSelectedIds.length}
              isMutating={isBulkMutating}
              onClearSelection={() => setSelectedIds([])}
              onRequestBulkDeactivate={() =>
                setConfirmState({ type: "bulk-deactivate" })
              }
              onRequestBulkReactivate={() =>
                setConfirmState({ type: "bulk-reactivate" })
              }
            />
          )}

          <StudentTable
            students={filteredStudents}
            totalReturnedCount={safeStudents.length}
            hasActiveFilters={hasActiveFilters}
            canCreateStudents={Boolean(authContext?.canCreateStudents)}
            canManageStatus={Boolean(authContext?.canManageStudentStatus)}
            selectedIds={effectiveSelectedIds}
            pendingStudentId={pendingStudentId}
            isLoading={isLoading}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            onClearFilters={handleClearAllFilters}
            onRequestStatusToggle={(student) =>
              setConfirmState({ type: "single", student })
            }
          />
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={
          confirmState?.type === "bulk-deactivate"
            ? `Deactivate ${effectiveSelectedIds.length} selected student(s)?`
            : confirmState?.type === "bulk-reactivate"
              ? `Reactivate ${effectiveSelectedIds.length} selected student(s)?`
              : confirmState?.student?.is_active !== false
                ? "Deactivate student?"
                : "Reactivate student?"
        }
        message={
          confirmState?.type === "bulk-deactivate"
            ? `Deactivating ${effectiveSelectedIds.length} student(s) marks their records inactive while preserving all historical enrollments, placements, scores, and results.`
            : confirmState?.type === "bulk-reactivate"
              ? `Reactivating ${effectiveSelectedIds.length} student(s) restores active status without altering historical enrollments or placements.`
              : confirmState?.student
                ? confirmState.student.is_active !== false
                  ? `Deactivate ${formatStudentFullName(confirmState.student)} (${
                      confirmState.student.registration_number
                    })? Historical enrollments, placements, and scores are preserved.`
                  : `Reactivate ${formatStudentFullName(confirmState.student)} (${
                      confirmState.student.registration_number
                    })? Active status will be restored without altering historical records.`
                : ""
        }
        confirmLabel={
          confirmState?.type === "bulk-deactivate"
            ? "Bulk Deactivate"
            : confirmState?.type === "bulk-reactivate"
              ? "Bulk Reactivate"
              : confirmState?.student?.is_active !== false
                ? "Deactivate Student"
                : "Reactivate Student"
        }
        confirmVariant={
          confirmState?.type === "bulk-deactivate" ||
          (confirmState?.type === "single" &&
            confirmState?.student?.is_active !== false)
            ? "danger"
            : "primary"
        }
        isSubmitting={isBusy}
        onConfirm={handleConfirm}
        onCancel={() => {
          if (!isBusy) {
            setConfirmState(null);
          }
        }}
      />
    </div>
  );
}

export default StudentDirectory;
