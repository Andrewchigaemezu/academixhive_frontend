import { Link } from "react-router-dom";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import { StaffRoleBadge, StaffStatusBadge } from "./StaffStatusBadge";
import { canManageTargetStaff } from "../../api/staffApi";
import styles from "./StaffTable.module.css";

function StaffTable({
  staff = [],
  totalReturnedCount = 0,
  hasActiveFilters = false,
  authContext = null,
  isLoading = false,
  pendingUserId = null,
  onClearFilters,
  onRequestStatusToggle,
}) {
  if (isLoading && staff.length === 0) {
    return (
      <section className={styles.card} aria-label="Loading staff directory">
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
          <P14B className={styles.emptyTitle}>No staff accounts found</P14B>
          <P14 className={styles.emptyBody}>
            No staff members have been provisioned for this school yet.
          </P14>
          {authContext?.canCreateStaff && (
            <Link to="/dashboard/staff/new" className={styles.emptyCreateLink}>
              <P12B className={styles.emptyCreateText}>Add First Staff Member</P12B>
            </Link>
          )}
        </div>
      </section>
    );
  }

  if (staff.length === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>No matching staff members</P14B>
          <P14 className={styles.emptyBody}>
            No staff records match your current search, role, or status filter.
          </P14>
          {typeof onClearFilters === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onClearFilters}
              className={styles.emptyResetBtn}
            >
              Reset Filters
            </Button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={styles.card} aria-label="School staff directory table">
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">
                <P12B className={styles.thLabel}>Full Name</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Email</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Phone</P12B>
              </th>
              <th scope="col">
                <P12B className={styles.thLabel}>Role</P12B>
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
            {staff.map((member) => {
              const isActive = member.is_active !== false;
              const isPending = pendingUserId === member.id;
              const canManageMember = canManageTargetStaff(authContext, member);
              const isSelf = authContext?.userId === member.id;

              return (
                <tr key={member.id} className={styles.row}>
                  <td data-label="Full Name">
                    <div className={styles.nameCell}>
                      {authContext?.canViewStaff ? (
                        <Link
                          to={`/dashboard/staff/${member.id}`}
                          className={styles.nameLink}
                        >
                          <P14B className={styles.staffName}>
                            {member.full_name}
                          </P14B>
                        </Link>
                      ) : (
                        <P14B className={styles.staffName}>{member.full_name}</P14B>
                      )}
                      {isSelf && (
                        <span className={styles.selfBadge}>
                          <P12B className={styles.selfBadgeText}>You</P12B>
                        </span>
                      )}
                    </div>
                  </td>

                  <td data-label="Email">
                    <P14 className={styles.cellText}>{member.email}</P14>
                  </td>

                  <td data-label="Phone">
                    <P14 className={styles.cellText}>{member.phone || "—"}</P14>
                  </td>

                  <td data-label="Role">
                    <StaffRoleBadge role={member.role} />
                  </td>

                  <td data-label="Status">
                    <StaffStatusBadge isActive={isActive} />
                  </td>

                  <td data-label="Actions" className={styles.actionsCell}>
                    <div className={styles.actionRow}>
                      {authContext?.canViewStaff && (
                        <Link
                          to={`/dashboard/staff/${member.id}`}
                          className={styles.viewLink}
                        >
                          <P12B className={styles.viewLinkText}>
                            {canManageMember ? "View / Edit" : "View Profile"}
                          </P12B>
                        </Link>
                      )}

                      {canManageMember && (
                        <Button
                          type="button"
                          variant={isActive ? "secondary" : "primary"}
                          isLoading={isPending}
                          loadingText={
                            isActive ? "Deactivating..." : "Reactivating..."
                          }
                          disabled={pendingUserId !== null && !isPending}
                          onClick={() => onRequestStatusToggle(member)}
                          className={`${styles.toggleBtn} ${
                            isActive ? styles.deactivateBtn : styles.reactivateBtn
                          }`}
                        >
                          {isActive ? "Deactivate" : "Reactivate"}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default StaffTable;
