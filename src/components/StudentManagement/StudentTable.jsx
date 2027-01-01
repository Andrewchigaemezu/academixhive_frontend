import { Link } from "react-router-dom";
import { formatStudentFullName } from "../../api/studentsApi";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import StudentStatusBadge from "./StudentStatusBadge";
import styles from "./StudentTable.module.css";

function StudentTable({
  students = [],
  totalReturnedCount = 0,
  hasActiveFilters = false,
  canCreateStudents = false,
  emptyCreateTo = "/dashboard/students/new",
  canManageStatus = false,
  canViewProfile = true,
  getStudentProfileUrl = null,
  selectedIds = [],
  pendingStudentId = null,
  isLoading = false,
  onToggleSelect,
  onToggleSelectAll,
  onClearFilters,
  onRequestStatusToggle,
}) {
  if (isLoading && students.length === 0) {
    return (
      <section className={styles.card} aria-label="Loading student directory">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      </section>
    );
  }

  if (totalReturnedCount === 0 && !hasActiveFilters) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No students found</P14B>
          <P14 className={styles.emptyBody}>
            There are no student records matching the default active scope for
            this school yet.
          </P14>
          {canCreateStudents && (
            <Link to={emptyCreateTo} className={styles.emptyCreateBtn}>
              <P12B className={styles.emptyCreateText}>
                Register First Student
              </P12B>
            </Link>
          )}
        </div>
      </section>
    );
  }

  if (students.length === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No matching students</P14B>
          <P14 className={styles.emptyBody}>
            No student records match your current search or academic filters.
          </P14>
          {typeof onClearFilters === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onClearFilters}
              className={styles.resetBtn}
            >
              Reset Filters
            </Button>
          )}
        </div>
      </section>
    );
  }

  const selectedSet = new Set(selectedIds);
  const allDisplayedSelected =
    students.length > 0 && students.every((s) => selectedSet.has(s.id));

  return (
    <section className={styles.card} aria-label="School students table">
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {canManageStatus && (
                <th scope="col" className={styles.checkboxHeader}>
                  <input
                    type="checkbox"
                    checked={allDisplayedSelected}
                    aria-label="Select all displayed students"
                    onChange={() => onToggleSelectAll(students)}
                    className={styles.checkbox}
                  />
                </th>
              )}
              <th scope="col">
                <P12B className={styles.thLabel}>Reg. Number</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Student Name</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Gender</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Date of Birth</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Status</P12B>
              </th>
              {(canViewProfile || canManageStatus) && (
                <th scope="col" className={styles.actionsHeader}>
                  <P12B className={styles.thLabel}>Actions</P12B>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const fullName = formatStudentFullName(student);
              const isActive = student.is_active !== false;
              const isSelected = selectedSet.has(student.id);
              const isPending = pendingStudentId === student.id;
              const profileUrl =
                typeof getStudentProfileUrl === "function"
                  ? getStudentProfileUrl(student)
                  : `/dashboard/students/${student.id}`;

              return (
                <tr key={student.id} className={styles.row}>
                  {canManageStatus && (
                    <td className={styles.checkboxCell}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        aria-label={`Select ${fullName}`}
                        onChange={() => onToggleSelect(student.id)}
                        className={styles.checkbox}
                      />
                    </td>
                  )}

                  <td>
                    <P14B className={styles.regText}>
                      {student.registration_number}
                    </P14B>
                  </td>

                  <td>
                    {canViewProfile ? (
                      <Link to={profileUrl} className={styles.nameLink}>
                        <P14B className={styles.studentName}>{fullName}</P14B>
                      </Link>
                    ) : (
                      <P14B className={styles.studentName}>{fullName}</P14B>
                    )}
                  </td>

                  <td>
                    <P14 className={styles.cellText}>{student.gender || "—"}</P14>
                  </td>

                  <td>
                    <P14 className={styles.cellText}>
                      {student.date_of_birth || "—"}
                    </P14>
                  </td>

                  <td>
                    <StudentStatusBadge isActive={isActive} />
                  </td>

                  {(canViewProfile || canManageStatus) && (
                    <td className={styles.actionsCell}>
                      <div className={styles.actionRow}>
                        {canViewProfile && (
                          <Link to={profileUrl} className={styles.viewLink}>
                            <P12B className={styles.viewLinkText}>
                              View Profile
                            </P12B>
                          </Link>
                        )}

                        {canManageStatus && (
                          <Button
                            type="button"
                            variant={isActive ? "secondary" : "primary"}
                            isLoading={isPending}
                            loadingText={
                              isActive ? "Deactivating..." : "Reactivating..."
                            }
                            disabled={pendingStudentId !== null && !isPending}
                            onClick={() => onRequestStatusToggle(student)}
                            className={`${styles.toggleBtn} ${
                              isActive
                                ? styles.deactivateBtn
                                : styles.reactivateBtn
                            }`}
                          >
                            {isActive ? "Deactivate" : "Reactivate"}
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default StudentTable;
