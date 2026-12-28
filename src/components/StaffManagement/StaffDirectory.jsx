import { useMemo, useState } from "react";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import StaffDirectoryFilters from "./StaffDirectoryFilters";
import StaffTable from "./StaffTable";
import StaffWorkspaceHeader from "./StaffWorkspaceHeader";
import styles from "./StaffDirectory.module.css";

function matchesStaffSearch(member, query = "") {
  const normalized = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!normalized) {
    return true;
  }

  const fields = [member?.full_name, member?.email]
    .filter(Boolean)
    .map((val) => String(val).toLowerCase());

  return fields.some((field) => field.includes(normalized));
}

function StaffDirectory({
  authContext,
  staff = [],
  roleFilter = "",
  statusFilter = "all",
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  pendingUserId = null,
  feedback = null,
  onRoleFilterChange,
  onStatusFilterChange,
  onClearServerFilters,
  onToggleStaffStatus,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmMember, setConfirmMember] = useState(null);

  const safeStaff = useMemo(
    () => (Array.isArray(staff) ? staff : []),
    [staff]
  );

  const filteredStaff = useMemo(
    () => safeStaff.filter((member) => matchesStaffSearch(member, searchQuery)),
    [safeStaff, searchQuery]
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(roleFilter) ||
    statusFilter !== "all";

  function handleClearAllFilters() {
    setSearchQuery("");
    if (typeof onClearServerFilters === "function") {
      onClearServerFilters();
    }
  }

  async function handleConfirmStatusChange() {
    if (!confirmMember || typeof onToggleStaffStatus !== "function") {
      return;
    }
    const target = confirmMember;
    await onToggleStaffStatus(target);
    setConfirmMember(null);
  }

  const isConfirmActive = confirmMember
    ? confirmMember.is_active !== false
    : false;

  return (
    <StaffWorkspaceHeader
      authContext={authContext}
      title="Staff Directory"
      description="Inspect active and inactive school staff accounts, filter by role or status, and manage authorized profiles."
      primaryAction={
        authContext?.canCreateStaff
          ? { to: "/dashboard/staff/new", label: "+ Add Staff" }
          : null
      }
    >
      {!authContext?.canViewStaff ? (
        <FormError
          variant="error"
          title="Staff directory access required"
          message="Your role does not hold view_users or manage_users permission to browse the school staff directory."
        />
      ) : (
        <div className={styles.content}>
          {feedback?.message && (
            <FormError
              variant={feedback.type === "success" ? "success" : "error"}
              title={feedback.title}
              message={feedback.message}
            />
          )}

          {errorMessage ? (
            <div className={styles.errorBox}>
              <FormError
                variant="error"
                title="Unable to load staff directory"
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
              <StaffDirectoryFilters
                searchQuery={searchQuery}
                roleFilter={roleFilter}
                statusFilter={statusFilter}
                totalCount={safeStaff.length}
                filteredCount={filteredStaff.length}
                onSearchChange={setSearchQuery}
                onRoleFilterChange={onRoleFilterChange}
                onStatusFilterChange={onStatusFilterChange}
                onClearFilters={handleClearAllFilters}
                onRefresh={onRetry}
                isRefreshing={isRefreshing}
              />

              <StaffTable
                staff={filteredStaff}
                totalReturnedCount={safeStaff.length}
                hasActiveFilters={hasActiveFilters}
                authContext={authContext}
                isLoading={isLoading}
                pendingUserId={pendingUserId}
                onClearFilters={handleClearAllFilters}
                onRequestStatusToggle={setConfirmMember}
              />
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmMember)}
        title={
          isConfirmActive ? "Deactivate staff account?" : "Reactivate staff account?"
        }
        message={
          confirmMember
            ? isConfirmActive
              ? `Deactivate ${confirmMember.full_name} (${confirmMember.email})? Deactivating a staff account closes that staff member's active teacher assignments and immediately invalidates active sessions.`
              : `Reactivate ${confirmMember.full_name} (${confirmMember.email})? Reactivating a staff account restores account sign-in, but does not automatically reopen previously closed teacher assignments.`
            : ""
        }
        confirmLabel={isConfirmActive ? "Deactivate Staff" : "Reactivate Staff"}
        confirmVariant={isConfirmActive ? "danger" : "primary"}
        isSubmitting={Boolean(confirmMember && pendingUserId === confirmMember.id)}
        loadingText={isConfirmActive ? "Deactivating..." : "Reactivating..."}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => {
          if (pendingUserId === null) {
            setConfirmMember(null);
          }
        }}
      />
    </StaffWorkspaceHeader>
  );
}

export default StaffDirectory;
