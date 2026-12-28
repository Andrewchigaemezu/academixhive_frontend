import { useMemo, useState } from "react";
import { formatApplicationReference } from "../../api/schoolRegistrationsApi";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import SchoolApplicationsFilters from "./SchoolApplicationsFilters";
import SchoolApplicationsPagination from "./SchoolApplicationsPagination";
import SchoolApplicationsTable from "./SchoolApplicationsTable";
import styles from "./SchoolApplications.module.css";

function matchesApplicationSearch(application, query) {
  const normalized = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!normalized) {
    return true;
  }

  const fields = [
    formatApplicationReference(application?.id),
    application?.school_name,
    application?.school_email,
    application?.applicant_name,
    application?.applicant_email,
  ]
    .filter(Boolean)
    .map((val) => String(val).toLowerCase());

  return fields.some((field) => field.includes(normalized));
}

function SchoolApplications({
  isSuperAdmin = false,
  items = [],
  pagination = { page: 1, per_page: 20, total: 0, total_pages: 1 },
  statusFilter = "",
  initialSearchQuery = "",
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  onStatusFilterChange,
  onPageChange,
  onPerPageChange,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);

  const filteredItems = useMemo(() => {
    return safeItems.filter((app) => matchesApplicationSearch(app, searchQuery));
  }, [safeItems, searchQuery]);

  if (!isSuperAdmin) {
    return (
      <div className={styles.page}>
        <FormError
          variant="error"
          title="Platform administrator access required"
          message="Only authenticated SUPER_ADMIN accounts can inspect and review school registration applications."
        />
      </div>
    );
  }

  function handleClearFilters() {
    setSearchQuery("");
    if (statusFilter && typeof onStatusFilterChange === "function") {
      onStatusFilterChange("");
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerCopy}>
          <div className={styles.badgeRow}>
            <span className={styles.rolePill}>
              <P12B className={styles.rolePillText}>SUPER_ADMIN</P12B>
            </span>
            <span className={styles.scopePill}>
              <P12 className={styles.scopePillText}>School Onboarding Review</P12>
            </span>
          </div>
          <H2B className={styles.heading}>School Applications</H2B>
          <P14 className={styles.subtitle}>
            Inspect incoming school registration requests, approve qualified schools for
            atomic provisioning, or reject invalid applications with documented reasons.
          </P14>
        </div>

        <div className={styles.summaryPill}>
          <P12 className={styles.summaryLabel}>
            {statusFilter ? `${statusFilter} Count` : "Total Applications"}
          </P12>
          <P12B className={styles.summaryValue}>{pagination.total ?? 0}</P12B>
        </div>
      </header>

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load school applications"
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
          <SchoolApplicationsFilters
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onSearchChange={setSearchQuery}
            onStatusFilterChange={onStatusFilterChange}
            onClearFilters={handleClearFilters}
            onRefresh={onRetry}
            isRefreshing={isRefreshing}
          />

          <SchoolApplicationsTable
            applications={filteredItems}
            totalServerItems={pagination.total ?? safeItems.length}
            hasSearchQuery={Boolean(searchQuery.trim())}
            hasStatusFilter={Boolean(statusFilter)}
            isLoading={isLoading}
            onClearFilters={handleClearFilters}
          />

          <SchoolApplicationsPagination
            page={pagination.page ?? 1}
            perPage={pagination.per_page ?? 20}
            total={pagination.total ?? 0}
            totalPages={pagination.total_pages ?? 1}
            onPageChange={onPageChange}
            onPerPageChange={onPerPageChange}
          />
        </>
      )}
    </div>
  );
}

export default SchoolApplications;
