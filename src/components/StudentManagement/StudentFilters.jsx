import { Link } from "react-router-dom";
import P12, { P12B } from "../../utilities/P12";
import Button from "../shared/Button";
import styles from "./StudentFilters.module.css";

function StudentFilters({
  authContext,
  searchQuery = "",
  sessions = [],
  selectedSessionId = "",
  terms = [],
  selectedTermId = "",
  classes = [],
  selectedClassId = "",
  statusFilter = "true",
  totalCount = 0,
  filteredCount = 0,
  onSearchChange,
  onSessionChange,
  onTermChange,
  onClassChange,
  onStatusChange,
  onClearFilters,
  onRefresh,
  isRefreshing = false,
}) {
  const canViewInactive = Boolean(authContext?.canViewInactiveStudents);
  const statusOptions = canViewInactive
    ? [
        { key: "true", label: "Active" },
        { key: "false", label: "Inactive" },
        { key: "all", label: "All Statuses" },
      ]
    : [{ key: "true", label: "Active Only" }];

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(selectedSessionId) ||
    Boolean(selectedTermId) ||
    Boolean(selectedClassId) ||
    statusFilter !== "true";

  return (
    <section
      className={styles.filterCard}
      aria-label="Student directory search and filters"
    >
      <div className={styles.topBar}>
        <div className={styles.searchWrap}>
          <label htmlFor="student-directory-search" className={styles.srOnly}>
            Search students by registration number or name
          </label>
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
            id="student-directory-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search loaded students by registration number or name..."
            className={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className={styles.clearBtn}
              aria-label="Clear search query"
            >
              <P12B className={styles.clearBtnText}>Clear</P12B>
            </button>
          )}
        </div>

        <div className={styles.quickLinks}>
          {authContext?.canCreateStudents && (
            <Link to="/dashboard/students/new" className={styles.primaryLink}>
              <P12B className={styles.primaryLinkText}>+ Register Student</P12B>
            </Link>
          )}
          {authContext?.canMoveStudents && (
            <Link
              to="/dashboard/students/transfers"
              className={styles.secondaryLink}
            >
              <P12B className={styles.secondaryLinkText}>
                Transfers & Promotions
              </P12B>
            </Link>
          )}
        </div>
      </div>

      <div className={styles.dropdownGrid}>
        <div className={styles.field}>
          <label htmlFor="student-filter-session" className={styles.label}>
            <P12B className={styles.labelText}>Academic Session</P12B>
          </label>
          <select
            id="student-filter-session"
            value={selectedSessionId}
            disabled={sessions.length === 0}
            onChange={(e) => onSessionChange(e.target.value)}
            className={styles.select}
          >
            <option value="">All Sessions ({sessions.length})</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.is_active ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="student-filter-term" className={styles.label}>
            <P12B className={styles.labelText}>Academic Term</P12B>
          </label>
          <select
            id="student-filter-term"
            value={selectedTermId}
            disabled={!selectedSessionId || terms.length === 0}
            onChange={(e) => onTermChange(e.target.value)}
            className={styles.select}
          >
            <option value="">
              {selectedSessionId
                ? `All Terms (${terms.length})`
                : "Select a session first"}
            </option>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                Term {t.term_number} — {t.name}
                {t.is_active ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="student-filter-class" className={styles.label}>
            <P12B className={styles.labelText}>Class & Arm</P12B>
          </label>
          <select
            id="student-filter-class"
            value={selectedClassId}
            disabled={!selectedSessionId || classes.length === 0}
            onChange={(e) => onClassChange(e.target.value)}
            className={styles.select}
          >
            <option value="">
              {selectedSessionId
                ? `All Classes (${classes.length})`
                : "Select a session first"}
            </option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.level} {c.arm}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.footerRow}>
        <div
          className={styles.statusGroup}
          role="group"
          aria-label="Filter by student active status"
        >
          {statusOptions.map((opt) => {
            const selected = statusFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={selected}
                onClick={() => onStatusChange(opt.key)}
                className={`${styles.statusTab} ${
                  selected ? styles.statusTabActive : ""
                }`}
              >
                <P12B className={styles.statusTabLabel}>{opt.label}</P12B>
              </button>
            );
          })}
          <P12 className={styles.countNote}>
            Showing {filteredCount} of {totalCount} returned (no server-side
            pagination)
          </P12>
        </div>

        <div className={styles.utilityButtons}>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={onClearFilters}
              className={styles.compactBtn}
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
            className={styles.compactBtn}
          >
            Refresh List
          </Button>
        </div>
      </div>
    </section>
  );
}

export default StudentFilters;
