import { useState } from "react";
import { Link } from "react-router-dom";
import { formatStudentFullName } from "../../api/studentsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import StudentForm from "./StudentForm";
import StudentStatusBadge from "./StudentStatusBadge";
import styles from "./StudentProfile.module.css";

function StudentProfile({
  authContext,
  student = null,
  errorMessage = "",
  errorStatus = null,
  isLoading = false,
  isRefreshing = false,
  isUpdating = false,
  isTogglingStatus = false,
  updateError = "",
  feedback = null,
  onUpdateBiodata,
  onToggleStatus,
  onRetry,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!authContext?.canViewStudents) {
    return (
      <FormError
        variant="error"
        title="Student profile access required"
        message="Your account does not hold permission to inspect student profiles."
      />
    );
  }

  if (isLoading && !student) {
    return (
      <div className={styles.skeletonGrid} aria-label="Loading student profile">
        <div className={styles.skeletonCard} />
        <div className={styles.skeletonCard} />
      </div>
    );
  }

  if (errorMessage || !student) {
    return (
      <div className={styles.errorContainer}>
        <FormError
          variant="error"
          title={
            errorStatus === 403
              ? "Student profile access denied"
              : errorStatus === 404
                ? "Student not found"
                : "Unable to load student profile"
          }
          message={
            errorMessage || "The requested student record could not be loaded."
          }
        />
        <div className={styles.errorActions}>
          <Link to="/dashboard/students" className={styles.backBtn}>
            <P12B className={styles.backBtnText}>Back to Student Directory</P12B>
          </Link>
          {errorStatus !== 403 && errorStatus !== 404 && typeof onRetry === "function" && (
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
          )}
        </div>
      </div>
    );
  }

  const fullName = formatStudentFullName(student);
  const isActive = student.is_active !== false;

  async function handleConfirmStatus() {
    if (typeof onToggleStatus !== "function") {
      return;
    }
    const ok = await onToggleStatus(student);
    if (ok !== false) {
      setConfirmOpen(false);
    }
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

      <div
        className={
          authContext?.canManageStudentStatus
            ? styles.topGrid
            : styles.topGridSingle
        }
      >
        <section className={styles.card} aria-label="Student biodata summary">
          <div className={styles.cardHeader}>
            <div>
              <H4B className={styles.cardTitle}>{fullName}</H4B>
              <P12 className={styles.regSub}>
                Registration No: {student.registration_number}
              </P12>
            </div>
            <StudentStatusBadge isActive={isActive} />
          </div>

          <dl className={styles.detailsGrid}>
            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Surname</P12B>
              </dt>
              <dd>
                <P14B className={styles.detailVal}>{student.surname}</P14B>
              </dd>
            </div>

            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>First Name</P12B>
              </dt>
              <dd>
                <P14B className={styles.detailVal}>{student.first_name}</P14B>
              </dd>
            </div>

            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Other Name</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailText}>
                  {student.other_name || "Not provided"}
                </P14>
              </dd>
            </div>

            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Gender</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailText}>{student.gender || "—"}</P14>
              </dd>
            </div>

            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Date of Birth</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailText}>
                  {student.date_of_birth || "—"}
                </P14>
              </dd>
            </div>

            <div className={styles.detailItem}>
              <dt>
                <P12B className={styles.detailLabel}>Record Created</P12B>
              </dt>
              <dd>
                <P14 className={styles.detailText}>
                  {student.created_at
                    ? String(student.created_at).slice(0, 10)
                    : "—"}
                </P14>
              </dd>
            </div>
          </dl>
        </section>

        {authContext?.canManageStudentStatus && (
          <section className={styles.card} aria-label="Student status control">
            <div className={styles.cardHeader}>
              <H4B className={styles.cardTitle}>Account Status</H4B>
            </div>
            <P14 className={styles.statusCopy}>
              {isActive
                ? "Deactivating this student marks the account inactive while preserving all enrollments, placements, scores, and results."
                : "Reactivating restores active student status without modifying historical placements or scores."}
            </P14>
            <div>
              <Button
                type="button"
                variant={isActive ? "secondary" : "primary"}
                isLoading={isTogglingStatus}
                loadingText={isActive ? "Deactivating..." : "Reactivating..."}
                onClick={() => setConfirmOpen(true)}
                className={`${styles.statusBtn} ${
                  isActive ? styles.deactivateBtn : styles.reactivateBtn
                }`}
              >
                {isActive ? "Deactivate Student" : "Reactivate Student"}
              </Button>
            </div>
          </section>
        )}
      </div>

      {authContext?.canEditStudents && (
        isActive ? (
          <StudentForm
            key={`${student.id}:${student.surname}:${student.first_name}:${
              student.other_name || ""
            }:${student.gender || ""}:${student.date_of_birth || ""}`}
            mode="edit"
            initialValues={student}
            isSubmitting={isUpdating}
            apiError={updateError}
            onSubmit={onUpdateBiodata}
          />
        ) : (
          <section className={styles.noticeCard}>
            <P14B className={styles.noticeTitle}>Editing Disabled</P14B>
            <P14 className={styles.noticeBody}>
              Inactive student profiles cannot be edited until reactivated by an
              authorized school administrator.
            </P14>
          </section>
        )
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title={isActive ? "Deactivate student?" : "Reactivate student?"}
        message={
          isActive
            ? `Deactivate ${fullName} (${student.registration_number})? This sets the student's status to inactive while preserving all historical academic records.`
            : `Reactivate ${fullName} (${student.registration_number})? Active status will be restored without modifying historical records.`
        }
        confirmLabel={isActive ? "Deactivate Student" : "Reactivate Student"}
        confirmVariant={isActive ? "danger" : "primary"}
        isSubmitting={isTogglingStatus}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          if (!isTogglingStatus) {
            setConfirmOpen(false);
          }
        }}
      />
    </div>
  );
}

export default StudentProfile;
