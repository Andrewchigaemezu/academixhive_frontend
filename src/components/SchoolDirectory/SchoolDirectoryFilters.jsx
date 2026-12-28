import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./SchoolDirectoryFilters.module.css";

function SchoolDirectoryFilters({
  searchQuery = "",
  statusFilter = "all",
  counts = { all: 0, active: 0, inactive: 0 },
  onSearchChange,
  onStatusFilterChange,
  onClearFilters,
  onRefresh,
  isRefreshing = false,
}) {
  const filterOptions = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "inactive", label: "Inactive", count: counts.inactive },
  ];

  const hasFilters = Boolean(searchQuery.trim()) || statusFilter !== "all";

  return (
    <section className={styles.filterBar} aria-label="School search and filters">
      <div className={styles.searchGroup}>
        <label htmlFor="school-directory-search" className={styles.srOnly}>
          Search schools by name, email, or phone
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
            id="school-directory-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by school name, email, or phone..."
            className={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className={styles.clearInputBtn}
              aria-label="Clear search text"
            >
              <P12B className={styles.clearInputText}>Clear</P12B>
            </button>
          )}
        </div>
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.statusTabs} role="group" aria-label="Filter by school status">
          {filterOptions.map((option) => {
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
                <span className={styles.statusTabCount}>
                  <P12 className={styles.statusTabCountText}>{option.count}</P12>
                </span>
              </button>
            );
          })}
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

export default SchoolDirectoryFilters;
