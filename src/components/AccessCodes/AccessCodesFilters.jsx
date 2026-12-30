import P12B from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./AccessCodesFilters.module.css";

const STATUS_OPTIONS = [
  { key: "", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "RESERVED", label: "Reserved" },
  { key: "REDEEMED", label: "Redeemed" },
  { key: "REVOKED", label: "Revoked" },
  { key: "EXPIRED", label: "Expired" },
];

function AccessCodesFilters({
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
      aria-label="Search and filter access codes"
    >
      <div className={styles.searchGroup}>
        <label htmlFor="access-codes-search" className={styles.srOnly}>
          Filter loaded access codes on this page by access code or status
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
            id="access-codes-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Filter codes loaded on this page by access code (ACADEMIXHIVE-...) or status..."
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
          aria-label="Filter access codes by backend status"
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
              Clear Filters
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

export default AccessCodesFilters;
