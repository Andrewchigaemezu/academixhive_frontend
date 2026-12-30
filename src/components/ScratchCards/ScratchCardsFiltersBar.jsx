import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./ScratchCardsFiltersBar.module.css";

const STATUS_OPTIONS = [
  { key: "", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "REVOKED", label: "Revoked" },
];

const SORT_OPTIONS = [
  { key: "created_desc", label: "Newest Created" },
  { key: "created_asc", label: "Oldest Created" },
  { key: "usage_desc", label: "Most Used (Loaded)" },
  { key: "student_asc", label: "Student Name (A–Z)" },
  { key: "status_asc", label: "Status" },
];

function ScratchCardsFiltersBar({
  filters,
  sessions = [],
  terms = [],
  classes = [],
  loadingMeta = false,
  isRefreshing = false,
  onFilterChange,
  onClearFilters,
  onRefresh,
}) {
  const {
    academicSessionId = "",
    academicTermId = "",
    schoolClassId = "",
    status = "",
    searchQuery = "",
    sortBy = "created_desc",
  } = filters || {};

  const hasActiveControls = Boolean(
    academicSessionId ||
      academicTermId ||
      schoolClassId ||
      status ||
      searchQuery.trim() ||
      sortBy !== "created_desc"
  );

  return (
    <section
      className={styles.filterCard}
      aria-label="Search, filter, and sort scratch cards"
    >
      <div className={styles.topRow}>
        <div className={styles.searchGroup}>
          <label htmlFor="scratch-cards-search" className={styles.srOnly}>
            Search loaded scratch cards by serial, card ID, student name, registration number, or class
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
              id="scratch-cards-search"
              type="search"
              value={searchQuery}
              onChange={(event) =>
                onFilterChange({ searchQuery: event.target.value })
              }
              placeholder="Search loaded page by serial (SC-...), student name, reg no., or class..."
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onFilterChange({ searchQuery: "" })}
                className={styles.clearInputBtn}
                aria-label="Clear search query"
              >
                <P12B className={styles.clearInputText}>Clear</P12B>
              </button>
            )}
          </div>
        </div>

        <div className={styles.sortGroup}>
          <label htmlFor="scratch-cards-sort" className={styles.selectLabel}>
            <P12B className={styles.labelText}>Sort (Loaded)</P12B>
          </label>
          <select
            id="scratch-cards-sort"
            value={sortBy}
            onChange={(event) =>
              onFilterChange({ sortBy: event.target.value })
            }
            className={styles.selectControl}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.selectsGrid}>
        <div className={styles.selectField}>
          <label htmlFor="scratch-filter-session" className={styles.selectLabel}>
            <P12B className={styles.labelText}>Academic Session</P12B>
          </label>
          <select
            id="scratch-filter-session"
            value={academicSessionId}
            disabled={loadingMeta}
            onChange={(event) =>
              onFilterChange({
                academicSessionId: event.target.value,
                academicTermId: "",
                schoolClassId: "",
                page: 1,
              })
            }
            className={styles.selectControl}
          >
            <option value="">All Sessions</option>
            {sessions.map((session) => (
              <option key={session.id} value={String(session.id)}>
                {session.name}
                {session.is_active ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.selectField}>
          <label htmlFor="scratch-filter-term" className={styles.selectLabel}>
            <P12B className={styles.labelText}>Academic Term</P12B>
          </label>
          <select
            id="scratch-filter-term"
            value={academicTermId}
            disabled={loadingMeta || !academicSessionId}
            onChange={(event) =>
              onFilterChange({
                academicTermId: event.target.value,
                page: 1,
              })
            }
            className={styles.selectControl}
          >
            <option value="">
              {academicSessionId ? "All Terms in Session" : "Select session first"}
            </option>
            {terms.map((term) => (
              <option key={term.id} value={String(term.id)}>
                {term.name}
                {term.is_active ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.selectField}>
          <label htmlFor="scratch-filter-class" className={styles.selectLabel}>
            <P12B className={styles.labelText}>Class (Issued Scope)</P12B>
          </label>
          <select
            id="scratch-filter-class"
            value={schoolClassId}
            disabled={loadingMeta || !academicSessionId}
            onChange={(event) =>
              onFilterChange({
                schoolClassId: event.target.value,
                page: 1,
              })
            }
            className={styles.selectControl}
          >
            <option value="">
              {academicSessionId ? "All Classes in Session" : "Select session first"}
            </option>
            {classes.map((cls) => (
              <option key={cls.id} value={String(cls.id)}>
                {`${cls.level || ""} ${cls.arm || ""}`.trim() || `Class #${cls.id}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.bottomRow}>
        <div
          className={styles.statusTabs}
          role="group"
          aria-label="Filter scratch cards by backend status"
        >
          {STATUS_OPTIONS.map((option) => {
            const isSelected = status === option.key;
            return (
              <button
                key={option.key || "ALL"}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onFilterChange({ status: option.key, page: 1 })
                }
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

      <P12 className={styles.scopeNote}>
        Session, Term, Class, Status, and Page filters query the backend directly;
        search text and sorting filter the currently loaded page.
      </P12>
    </section>
  );
}

export default ScratchCardsFiltersBar;
