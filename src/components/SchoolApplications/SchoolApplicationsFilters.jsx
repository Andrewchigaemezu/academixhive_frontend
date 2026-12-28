import P12B from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./SchoolApplicationsFilters.module.css";

const STATUS_OPTIONS = [
  { key: "", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

function SchoolApplicationsFilters({
  searchQuery = "",
  statusFilter = "",
  onSearchChange,
  onStatusFilterChange,
  onClearFilters,
  onRefresh,
  isRefreshing = false,
}) {
  const hasActiveControls = Boolean(searchQuery.trim()) || Boolean(statusFilter);

  return (
    <section
      className={styles.filterBar}
      aria-label="Search and filter school applications"
    >
      <div className={styles.searchGroup}>
        <label htmlFor="applications-search" className={styles.srOnly}>
          Search applications by reference, school, or applicant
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
            id="applications-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Filter current page by reference (APP-...), school name, email, or applicant..."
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

      <div className={styles.controlsRow}>
        <div
          className={styles.statusTabs}
          role="group"
          aria-label="Filter applications by status"
        >
          {STATUS_OPTIONS.map((option) => {
            const isSelected = statusFilter === option.key;
            return (
              <button
                key={option.key || "ALL"}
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
        </div>

        <div className={styles.utilityButtons}>
          {hasActiveControls && (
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
            Refresh
          </Button>
        </div>
      </div>
    </section>
  );
}

export default SchoolApplicationsFilters;
