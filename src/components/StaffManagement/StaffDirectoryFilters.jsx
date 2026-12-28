import { STAFF_ROLES, formatStaffRoleLabel } from "../../api/staffApi";
import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./StaffDirectoryFilters.module.css";

function StaffDirectoryFilters({
  searchQuery = "",
  roleFilter = "",
  statusFilter = "all",
  totalCount = 0,
  filteredCount = 0,
  onSearchChange,
  onRoleFilterChange,
  onStatusFilterChange,
  onClearFilters,
  onRefresh,
  isRefreshing = false,
}) {
  const statusOptions = [
    { key: "all", label: "All Statuses" },
    { key: "true", label: "Active" },
    { key: "false", label: "Inactive" },
  ];

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(roleFilter) ||
    statusFilter !== "all";

  return (
    <section
      className={styles.filterBar}
      aria-label="Staff search and filter controls"
    >
      <div className={styles.topControls}>
        <div className={styles.searchGroup}>
          <label htmlFor="staff-directory-search" className={styles.srOnly}>
            Search staff by name or email
          </label>
          <div className={styles.searchInputWrap}>
            <svg
              className={styles.searchIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              id="staff-directory-search"
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search displayed staff by name or email..."
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className={styles.clearInputBtn}
                aria-label="Clear search query"
              >
                <P12B className={styles.clearInputText}>Clear</P12B>
              </button>
            )}
          </div>
        </div>

        <div className={styles.roleGroup}>
          <label htmlFor="staff-role-filter" className={styles.srOnly}>
            Filter staff by role
          </label>
          <select
            id="staff-role-filter"
            value={roleFilter}
            onChange={(event) => onRoleFilterChange(event.target.value)}
            className={styles.roleSelect}
            aria-label="Filter staff by role"
          >
            <option value="">All Roles</option>
            {STAFF_ROLES.map((role) => (
              <option key={role} value={role}>
                {formatStaffRoleLabel(role)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.controlsRow}>
        <div
          className={styles.statusTabs}
          role="group"
          aria-label="Filter by account status"
        >
          {statusOptions.map((option) => {
            const isSelected = statusFilter === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onStatusFilterChange(option.key)}
                className={`${styles.statusTab} ${
                  isSelected ? styles.statusTabActive : ""
                }`}
              >
                <P12B className={styles.statusTabLabel}>{option.label}</P12B>
              </button>
            );
          })}

          <P12 className={styles.countNote}>
            Showing {filteredCount} of {totalCount} returned
          </P12>
        </div>

        <div className={styles.utilityButtons}>
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={onClearFilters}
              className={styles.compactButton}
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
            className={styles.compactButton}
          >
            Refresh List
          </Button>
        </div>
      </div>
    </section>
  );
}

export default StaffDirectoryFilters;
