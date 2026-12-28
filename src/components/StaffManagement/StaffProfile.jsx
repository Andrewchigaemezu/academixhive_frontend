import { useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import StaffForm from "./StaffForm";
import { StaffRoleBadge, StaffStatusBadge } from "./StaffStatusBadge";
import StaffWorkspaceHeader from "./StaffWorkspaceHeader";
import { canManageTargetStaff, formatStaffRoleLabel } from "../../api/staffApi";
import styles from "./StaffProfile.module.css";

function StaffProfile({
  authContext,
  staffMember = null,
  errorMessage = "",
  errorStatus = null,
  isLoading = false,
  isRefreshing = false,
  isUpdating = false,
  isTogglingStatus = false,
  updateError = "",
  feedback = null,
  onUpdateProfile,
  onToggleStatus,
  onRetry,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const canManage = canManageTargetStaff(authContext, staffMember);
  const isSelf =
    Boolean(authContext?.userId) &&
    Boolean(staffMember?.id) &&
    authContext.userId === staffMember.id;
  const isActive = staffMember ? staffMember.is_active !== false : false;

  async function handleConfirmStatus() {
    if (typeof onToggleStatus !== "function") {
      return;
    }
    const succeeded = await onToggleStatus(staffMember);
    if (succeeded !== false) {
      setConfirmOpen(false);
    }
  }

  return (
    <StaffWorkspaceHeader
      authContext={authContext}
      title={staffMember?.full_name || "Staff Profile"}
      description="Inspect staff account details and perform authorized profile updates or lifecycle actions."
      backLink={{ to: "/dashboard/staff", label: "Back to Staff Directory" }}
      requireSchoolContext={false}
    >
      {!authContext?.canViewStaff ? (
        <FormError
          variant="error"
          title="Staff profile access required"
          message="Your role does not hold view_users or manage_users permission to view individual staff profiles."
        />
      ) : isLoading && !staffMember ? (
        <div className={styles.skeletonGrid} aria-label="Loading staff profile">
          <div className={styles.skeletonCard} />
          <div className={styles.skeletonCard} />
        </div>
      ) : errorMessage || !staffMember ? (
        <div className={styles.errorContainer}>
          <FormError
            variant="error"
            title={
              errorStatus === 403
                ? "Staff profile access restricted"
                : errorStatus === 404
                  ? "Staff member not found"
                  : "Unable to load staff profile"
            }
            message={
              errorStatus === 403 && authContext?.isSuperAdmin
                ? `${errorMessage || "Backend authorization denied this request."} Note: Individual staff profile inspection (GET /api/users/<id>) enforces strict backend ownership and scope limits for SUPER_ADMIN.`
                : errorMessage || "The requested staff record could not be retrieved."
            }
          />
          <div className={styles.errorActions}>
            <Link to="/dashboard/staff" className={styles.secondaryLink}>
              <P12B className={styles.secondaryLinkText}>
                Back to Staff Directory
              </P12B>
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
      ) : (
        <div className={styles.content}>
          {feedback?.message && (
            <FormError
              variant={feedback.type === "success" ? "success" : "error"}
              title={feedback.title}
              message={feedback.message}
            />
          )}

          <div className={styles.summaryGrid}>
            <section className={styles.card} aria-label="Staff profile summary">
              <div className={styles.cardHeader}>
                <H4B className={styles.cardTitle}>Account Overview</H4B>
                <div className={styles.badgeGroup}>
                  <StaffRoleBadge role={staffMember.role} />
                  <StaffStatusBadge isActive={isActive} />
                </div>
              </div>

              <dl className={styles.detailsList}>
                <div className={styles.detailItem}>
                  <dt>
                    <P12B className={styles.detailLabel}>Full Name</P12B>
                  </dt>
                  <dd>
                    <P14B className={styles.detailValue}>
                      {staffMember.full_name}
                    </P14B>
                  </dd>
                </div>

                <div className={styles.detailItem}>
                  <dt>
                    <P12B className={styles.detailLabel}>Email Address</P12B>
                  </dt>
                  <dd>
                    <P14 className={styles.detailText}>{staffMember.email}</P14>
                  </dd>
                </div>

                <div className={styles.detailItem}>
                  <dt>
                    <P12B className={styles.detailLabel}>Phone Number</P12B>
                  </dt>
                  <dd>
                    <P14 className={styles.detailText}>
                      {staffMember.phone || "Not provided"}
                    </P14>
                  </dd>
                </div>

                <div className={styles.detailItem}>
                  <dt>
                    <P12B className={styles.detailLabel}>Assigned Roles</P12B>
                  </dt>
                  <dd>
                    <P14 className={styles.detailText}>
                      {Array.isArray(staffMember.roles) &&
                      staffMember.roles.length > 0
                        ? staffMember.roles.map(formatStaffRoleLabel).join(", ")
                        : formatStaffRoleLabel(staffMember.role)}
                    </P14>
                  </dd>
                </div>
              </dl>
            </section>

            <section className={styles.card} aria-label="Assigned school details">
              <div className={styles.cardHeader}>
                <H4B className={styles.cardTitle}>School Association</H4B>
              </div>

              {staffMember.school ? (
                <dl className={styles.detailsList}>
                  <div className={styles.detailItem}>
                    <dt>
                      <P12B className={styles.detailLabel}>School Name</P12B>
                    </dt>
                    <dd>
                      <P14B className={styles.detailValue}>
                        {staffMember.school.name}
                      </P14B>
                    </dd>
                  </div>

                  <div className={styles.detailItem}>
                    <dt>
                      <P12B className={styles.detailLabel}>School Email</P12B>
                    </dt>
                    <dd>
                      <P14 className={styles.detailText}>
                        {staffMember.school.email || "—"}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.detailItem}>
                    <dt>
                      <P12B className={styles.detailLabel}>School Phone</P12B>
                    </dt>
                    <dd>
                      <P14 className={styles.detailText}>
                        {staffMember.school.phone || "—"}
                      </P14>
                    </dd>
                  </div>

                  <div className={styles.detailItem}>
                    <dt>
                      <P12B className={styles.detailLabel}>Address</P12B>
                    </dt>
                    <dd>
                      <P14 className={styles.detailText}>
                        {staffMember.school.address || "—"}
                      </P14>
                    </dd>
                  </div>
                </dl>
              ) : (
                <P14 className={styles.detailText}>
                  No school details returned by the API for this account.
                </P14>
              )}
            </section>
          </div>

          {canManage ? (
            <div className={styles.managementGrid}>
              <section className={styles.card} aria-label="Edit staff profile">
                <div className={styles.sectionHeader}>
                  <H4B className={styles.cardTitle}>Edit Profile Information</H4B>
                  <P12 className={styles.sectionHint}>
                    Only full name and phone number can be updated. Email, role, and
                    password changes are not supported here.
                  </P12>
                </div>

                <StaffForm
                  key={`${staffMember.id}:${staffMember.full_name}:${
                    staffMember.phone || ""
                  }`}
                  mode="edit"
                  initialValues={{
                    full_name: staffMember.full_name || "",
                    phone: staffMember.phone || "",
                  }}
                  isSubmitting={isUpdating}
                  apiError={updateError}
                  onSubmit={onUpdateProfile}
                />
              </section>

              <section
                className={styles.card}
                aria-label="Account lifecycle controls"
              >
                <div className={styles.sectionHeader}>
                  <H4B className={styles.cardTitle}>Account Lifecycle</H4B>
                  <P14 className={styles.lifecycleCopy}>
                    {isActive
                      ? "Deactivating this account blocks sign-in and automatically closes any active form teacher or subject teacher assignments held by this staff member."
                      : "Reactivating a staff account restores login access, but does not automatically reopen previously closed teacher assignments."}
                  </P14>
                </div>

                <div className={styles.lifecycleActionRow}>
                  <Button
                    type="button"
                    variant={isActive ? "secondary" : "primary"}
                    isLoading={isTogglingStatus}
                    loadingText={
                      isActive ? "Deactivating..." : "Reactivating..."
                    }
                    onClick={() => setConfirmOpen(true)}
                    className={`${styles.lifecycleBtn} ${
                      isActive ? styles.deactivateBtn : styles.reactivateBtn
                    }`}
                  >
                    {isActive ? "Deactivate Staff Account" : "Reactivate Staff Account"}
                  </Button>
                </div>
              </section>
            </div>
          ) : (
            <section className={styles.noticeCard}>
              <P14B className={styles.noticeTitle}>Read-Only Profile View</P14B>
              <P14 className={styles.noticeBody}>
                {isSelf
                  ? "Self-management through administrative staff controls is disabled. Use your account settings for self-service profile updates."
                  : !authContext?.canManageStaff
                    ? "Your role does not hold manage_users permission to edit or toggle staff account status."
                    : `Your current role does not hold directional authority to edit or change account status for ${formatStaffRoleLabel(
                        staffMember.role
                      )} accounts.`}
              </P14>
            </section>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title={isActive ? "Deactivate staff account?" : "Reactivate staff account?"}
        message={
          staffMember
            ? isActive
              ? `Deactivate ${staffMember.full_name} (${staffMember.email})? Deactivating a staff account closes that staff member's active teacher assignments and immediately revokes active access.`
              : `Reactivate ${staffMember.full_name} (${staffMember.email})? Reactivating a staff account does not automatically reopen previously closed teacher assignments.`
            : ""
        }
        confirmLabel={isActive ? "Deactivate Staff" : "Reactivate Staff"}
        confirmVariant={isActive ? "danger" : "primary"}
        isSubmitting={isTogglingStatus}
        loadingText={isActive ? "Deactivating..." : "Reactivating..."}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          if (!isTogglingStatus) {
            setConfirmOpen(false);
          }
        }}
      />
    </StaffWorkspaceHeader>
  );
}

export default StaffProfile;
