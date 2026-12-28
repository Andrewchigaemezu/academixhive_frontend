import { useMemo, useState } from "react";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import SchoolDirectoryFilters from "./SchoolDirectoryFilters";
import SchoolDirectoryPagination from "./SchoolDirectoryPagination";
import SchoolDirectoryTable from "./SchoolDirectoryTable";
import styles from "./SchoolDirectory.module.css";

function matchesSchoolSearch(school, query = "") {
  const normalized = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!normalized) {
    return true;
  }

  const fields = [school?.name, school?.email, school?.phone]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());

  return fields.some((field) => field.includes(normalized));
}

function filterSchools(schools = [], { searchQuery = "", statusFilter = "all" } = {}) {
  const safeSchools = Array.isArray(schools) ? schools : [];

  return safeSchools.filter((school) => {
    if (statusFilter === "active" && school?.is_active === false) {
      return false;
    }
    if (statusFilter === "inactive" && school?.is_active !== false) {
      return false;
    }
    return matchesSchoolSearch(school, searchQuery);
  });
}

function paginateSchools(schools = [], page = 1, pageSize = 10) {
  const safeSchools = Array.isArray(schools) ? schools : [];
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const totalPages = Math.max(1, Math.ceil(safeSchools.length / safePageSize));
  const effectivePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const startIndex = (effectivePage - 1) * safePageSize;

  return {
    items: safeSchools.slice(startIndex, startIndex + safePageSize),
    effectivePage,
    totalPages,
  };
}

function SchoolDirectory({
  isSuperAdmin = false,
  schools = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  pendingSchoolId = null,
  feedback = null,
  initialSearchQuery = "",
  initialStatusFilter = "all",
  initialPage = 1,
  initialPageSize = 10,
  onToggleSchoolStatus,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [confirmSchool, setConfirmSchool] = useState(null);

  const safeSchools = useMemo(
    () => (Array.isArray(schools) ? schools : []),
    [schools]
  );

  const counts = useMemo(() => {
    const active = safeSchools.filter((s) => s?.is_active !== false).length;
    const inactive = safeSchools.filter((s) => s?.is_active === false).length;
    return {
      all: safeSchools.length,
      active,
      inactive,
    };
  }, [safeSchools]);

  const filteredSchools = useMemo(
    () => filterSchools(safeSchools, { searchQuery, statusFilter }),
    [safeSchools, searchQuery, statusFilter]
  );

  const {
    items: paginatedSchools,
    effectivePage,
    totalPages,
  } = useMemo(
    () => paginateSchools(filteredSchools, page, pageSize),
    [filteredSchools, page, pageSize]
  );

  if (!isSuperAdmin) {
    return (
      <div className={styles.page}>
        <FormError
          variant="error"
          title="Platform administrator access required"
          message="Only authenticated SUPER_ADMIN accounts can inspect and manage schools in the platform directory."
        />
      </div>
    );
  }

  function handleSearchChange(nextValue) {
    setSearchQuery(nextValue);
    setPage(1);
  }

  function handleStatusFilterChange(nextFilter) {
    setStatusFilter(nextFilter);
    setPage(1);
  }

  function handleClearFilters() {
    setSearchQuery("");
    setStatusFilter("all");
    setPage(1);
  }

  function handlePageSizeChange(nextSize) {
    setPageSize(nextSize);
    setPage(1);
  }

  async function handleConfirmStatusChange() {
    if (!confirmSchool || typeof onToggleSchoolStatus !== "function") {
      return;
    }

    const target = confirmSchool;
    await onToggleSchoolStatus(target);
    setConfirmSchool(null);
  }

  const isTargetActive = confirmSchool ? confirmSchool.is_active !== false : false;
  const hasActiveFilters = Boolean(searchQuery.trim()) || statusFilter !== "all";

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerCopy}>
          <div className={styles.badgeRow}>
            <span className={styles.rolePill}>
              <P12B className={styles.rolePillText}>SUPER_ADMIN</P12B>
            </span>
            <span className={styles.scopePill}>
              <P12 className={styles.scopePillText}>School Discovery & Lifecycle</P12>
            </span>
          </div>
          <H2B className={styles.heading}>School Directory</H2B>
          <P14 className={styles.subtitle}>
            Discover owned schools on AcademixHive, inspect school profiles, and manage
            active/deactivated school status.
          </P14>
        </div>

        <div className={styles.summaryPill}>
          <P12 className={styles.summaryLabel}>Owned Schools</P12>
          <P12B className={styles.summaryValue}>{safeSchools.length}</P12B>
        </div>
      </header>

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
            title="Unable to load school directory"
            message={errorMessage}
          />
          {typeof onRetry === "function" && (
            <Button
              type="button"
              variant="secondary"
              onClick={onRetry}
              isLoading={isRefreshing}
              loadingText="Retrying..."
              className={styles.retryButton}
            >
              Retry
            </Button>
          )}
        </div>
      ) : (
        <>
          <SchoolDirectoryFilters
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            counts={counts}
            onSearchChange={handleSearchChange}
            onStatusFilterChange={handleStatusFilterChange}
            onClearFilters={handleClearFilters}
            onRefresh={onRetry}
            isRefreshing={isRefreshing}
          />

          <SchoolDirectoryTable
            schools={paginatedSchools}
            totalOwnedSchools={safeSchools.length}
            hasActiveFilters={hasActiveFilters}
            isLoading={isLoading}
            pendingSchoolId={pendingSchoolId}
            onClearFilters={handleClearFilters}
            onRequestStatusToggle={(school) => setConfirmSchool(school)}
          />

          <SchoolDirectoryPagination
            page={effectivePage}
            pageSize={pageSize}
            totalItems={filteredSchools.length}
            totalPages={totalPages}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmSchool)}
        title={
          isTargetActive
            ? `Deactivate ${confirmSchool?.name || "school"}?`
            : `Reactivate ${confirmSchool?.name || "school"}?`
        }
        message={
          isTargetActive
            ? "Deactivating this school blocks portal access for its staff and users while preserving all academic, student, and historical records. You can reactivate it at any time."
            : "Reactivating this school restores portal access for the school and preserves all existing records."
        }
        confirmLabel={isTargetActive ? "Deactivate School" : "Activate School"}
        confirmVariant={isTargetActive ? "danger" : "primary"}
        isSubmitting={Boolean(confirmSchool && pendingSchoolId === confirmSchool.id)}
        loadingText={isTargetActive ? "Deactivating..." : "Activating..."}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setConfirmSchool(null)}
      />
    </div>
  );
}

export default SchoolDirectory;
