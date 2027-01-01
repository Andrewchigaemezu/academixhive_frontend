import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatStudentFullName } from "../../api/studentsApi";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import StudentTable from "../StudentManagement/StudentTable";
import { AssignmentStatusBadge } from "../TeacherAssignments/AssignmentStatusBadge";
import styles from "./FormTeacherClassDetails.module.css";

function matchesStudentQuery(student, query = "") {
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

function FormTeacherClassDetails({
  isTeacher = false,
  user = null,
  school = null,
  assignment = null,
  students = [],
  canViewStudentProfile = false,
  assignmentError = "",
  studentsError = "",
  isLoading = false,
  isRefreshing = false,
  onRetry = null,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const safeStudents = useMemo(
    () => (Array.isArray(students) ? students : []),
    [students]
  );

  const filteredStudents = useMemo(
    () => safeStudents.filter((student) => matchesStudentQuery(student, searchQuery)),
    [safeStudents, searchQuery]
  );

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const effectivePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(() => {
    const startIndex = (effectivePage - 1) * pageSize;
    return filteredStudents.slice(startIndex, startIndex + pageSize);
  }, [filteredStudents, effectivePage, pageSize]);

  const startItemIndex =
    filteredStudents.length === 0 ? 0 : (effectivePage - 1) * pageSize + 1;
  const endItemIndex = Math.min(effectivePage * pageSize, filteredStudents.length);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  const schoolName =
    school?.name ||
    user?.school?.name ||
    (user?.school_id ? `School #${user.school_id}` : "Assigned School");

  function handleSearchChange(event) {
    setSearchQuery(event.target.value);
    setPage(1);
  }

  function handleClearSearch() {
    setSearchQuery("");
    setPage(1);
  }

  function handlePageSizeChange(event) {
    setPageSize(Number(event.target.value) || 10);
    setPage(1);
  }

  if (!isTeacher) {
    return (
      <div className={styles.page}>
        <div className={styles.stateCard}>
          <FormError
            variant="error"
            title="Teacher role required"
            message="Class details and student rosters here are reserved for active school accounts holding the TEACHER role."
          />
          <div>
            <Link to="/dashboard" className={styles.backLink}>
              <P12B className={styles.backLinkText}>Return to Dashboard</P12B>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (assignmentError || !assignment) {
    return (
      <div className={styles.page}>
        <div className={styles.stateCard}>
          <FormError
            variant="error"
            title="Form Teacher class assignment unavailable"
            message={
              assignmentError ||
              "The requested Form Teacher assignment was not found or is no longer active."
            }
          />
          <div className={styles.stateActions}>
            <Link to="/dashboard/my-classes" className={styles.backBtn}>
              <P12B className={styles.backBtnText}>← Back to My Classes</P12B>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const registerUrl = `/dashboard/my-classes/${assignment.assignment_id}/register`;

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.topRow}>
          <Link to="/dashboard/my-classes" className={styles.backLink}>
            <span aria-hidden="true">←</span>
            <P12B className={styles.backLinkText}>Back to My Classes</P12B>
          </Link>
        </div>

        <div className={styles.headerMain}>
          <div className={styles.copy}>
            <div className={styles.badges}>
              <span className={styles.moduleBadge}>
                <P12B className={styles.moduleBadgeText}>Class Details</P12B>
              </span>
              <AssignmentStatusBadge isActive={assignment.is_active !== false} />
            </div>

            <H2B className={styles.heading}>{assignment.class_name}</H2B>
            <P14 className={styles.subtitle}>
              Viewing active students enrolled in this assigned class and
              academic term.
            </P14>
          </div>

          <div className={styles.headerActions}>
            <Link to={registerUrl} className={styles.registerBtn}>
              <P12B className={styles.registerBtnText}>Register Student</P12B>
            </Link>
            {typeof onRetry === "function" && (
              <Button
                type="button"
                variant="secondary"
                isLoading={isRefreshing}
                loadingText="Refreshing..."
                onClick={onRetry}
                className={styles.refreshBtn}
              >
                Refresh Roster
              </Button>
            )}
          </div>
        </div>

        <dl className={styles.contextGrid}>
          <div className={styles.contextItem}>
            <dt>
              <P12B className={styles.contextLabel}>School</P12B>
            </dt>
            <dd>
              <P14 className={styles.contextText}>{schoolName}</P14>
            </dd>
          </div>

          <div className={styles.contextItem}>
            <dt>
              <P12B className={styles.contextLabel}>Academic Session</P12B>
            </dt>
            <dd>
              <P14B className={styles.contextValue}>
                {assignment.session_name}
              </P14B>
            </dd>
          </div>

          <div className={styles.contextItem}>
            <dt>
              <P12B className={styles.contextLabel}>Academic Term</P12B>
            </dt>
            <dd>
              <P14B className={styles.contextValue}>{assignment.term_name}</P14B>
            </dd>
          </div>

          <div className={styles.contextItem}>
            <dt>
              <P12B className={styles.contextLabel}>Active Students</P12B>
            </dt>
            <dd>
              <P14B className={styles.contextValue}>{safeStudents.length}</P14B>
            </dd>
          </div>
        </dl>
      </header>

      {studentsError ? (
        <div className={styles.stateCard}>
          <FormError
            variant="error"
            title="Unable to load class student roster"
            message={studentsError}
          />
          <div className={styles.stateActions}>
            <Link to="/dashboard/my-classes" className={styles.backBtn}>
              <P12B className={styles.backBtnText}>← Back to My Classes</P12B>
            </Link>
            {typeof onRetry === "function" && (
              <Button
                type="button"
                variant="secondary"
                isLoading={isRefreshing}
                loadingText="Retrying..."
                onClick={onRetry}
              >
                Retry
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <section
            className={styles.toolbarCard}
            aria-label="Search class students"
          >
            <div className={styles.searchGroup}>
              <label htmlFor="class-student-search" className={styles.searchLabel}>
                <P12B className={styles.searchLabelText}>
                  Search Students in Class
                </P12B>
              </label>
              <div className={styles.searchInputRow}>
                <input
                  id="class-student-search"
                  type="search"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Search by registration number, surname, first name, or other name..."
                  className={styles.searchInput}
                />
                {searchQuery.trim() && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleClearSearch}
                    className={styles.clearBtn}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>

            <div className={styles.toolbarMeta}>
              <P12 className={styles.countSummary}>
                Showing {startItemIndex}–{endItemIndex} of{" "}
                {filteredStudents.length} matching student
                {filteredStudents.length === 1 ? "" : "s"}
                {filteredStudents.length !== safeStudents.length
                  ? ` (out of ${safeStudents.length} total)`
                  : ""}
              </P12>
            </div>
          </section>

          <StudentTable
            students={paginatedStudents}
            totalReturnedCount={safeStudents.length}
            hasActiveFilters={Boolean(searchQuery.trim())}
            canCreateStudents={true}
            emptyCreateTo={registerUrl}
            canManageStatus={false}
            canViewProfile={canViewStudentProfile}
            getStudentProfileUrl={(student) =>
              `/dashboard/students/${student.id}?assignmentId=${assignment.assignment_id}`
            }
            isLoading={isLoading}
            onClearFilters={handleClearSearch}
          />

          {filteredStudents.length > 0 && (
            <nav
              className={styles.paginationCard}
              aria-label="Class roster pagination"
            >
              <div className={styles.pageSizeGroup}>
                <label htmlFor="class-roster-page-size">
                  <P12 className={styles.pageSizeLabel}>Rows per page:</P12>
                </label>
                <select
                  id="class-roster-page-size"
                  value={pageSize}
                  onChange={handlePageSizeChange}
                  className={styles.pageSizeSelect}
                >
                  {[10, 20, 50].map((sizeOption) => (
                    <option key={sizeOption} value={sizeOption}>
                      {sizeOption}
                    </option>
                  ))}
                </select>
              </div>

              {totalPages > 1 && (
                <div className={styles.pageControls}>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={effectivePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className={styles.pageNavBtn}
                  >
                    Previous
                  </Button>

                  <div className={styles.pageNumbers}>
                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        aria-current={num === effectivePage ? "page" : undefined}
                        className={`${styles.pageNumberBtn} ${
                          num === effectivePage ? styles.pageNumberActive : ""
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    disabled={effectivePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className={styles.pageNavBtn}
                  >
                    Next
                  </Button>
                </div>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default FormTeacherClassDetails;
