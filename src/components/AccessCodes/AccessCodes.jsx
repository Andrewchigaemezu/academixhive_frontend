import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import AccessCodeDetailsModal from "./AccessCodeDetailsModal";
import AccessCodesFilters from "./AccessCodesFilters";
import AccessCodesPagination from "./AccessCodesPagination";
import AccessCodesSummaryGrid from "./AccessCodesSummaryGrid";
import AccessCodesTable from "./AccessCodesTable";
import GenerateAccessCodeModal from "./GenerateAccessCodeModal";
import RevokeAccessCodeModal from "./RevokeAccessCodeModal";
import styles from "./AccessCodes.module.css";

function matchesAccessCodeSearch(code, query) {
  const normalized = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!normalized) {
    return true;
  }

  const fields = [
    code?.id !== undefined && code?.id !== null ? String(code.id) : "",
    code?.id !== undefined && code?.id !== null ? `id ${code.id}` : "",
    code?.code_prefix,
    code?.status,
    code?.created_at,
    code?.expires_at || "no expiration",
  ]
    .filter(Boolean)
    .map((val) => String(val).toLowerCase());

  return fields.some((field) => field.includes(normalized));
}

function AccessCodes({
  isSuperAdmin = false,
  currentUser = null,
  items = [],
  pagination = { page: 1, per_page: 20, total: 0, total_pages: 1 },
  summary = null,
  statusFilter = "",
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  onStatusFilterChange,
  onPageChange,
  onPerPageChange,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [selectedCodeId, setSelectedCodeId] = useState(null);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);

  const filteredItems = useMemo(
    () => safeItems.filter((item) => matchesAccessCodeSearch(item, searchQuery)),
    [safeItems, searchQuery]
  );

  if (!isSuperAdmin) {
    return (
      <div className={styles.page}>
        <FormError
          variant="error"
          title="Platform administrator access required"
          message="Only authenticated SUPER_ADMIN accounts can generate, inspect, or revoke school registration access codes."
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

  function handleGenerated() {
    setFeedback(null);
    if (typeof onRetry === "function") {
      onRetry();
    }
  }

  function handleRevoked(result) {
    const targetPrefix = result?.code_prefix || revokeTarget?.code_prefix || "";
    setRevokeTarget(null);
    setDetailsRefreshKey((prev) => prev + 1);
    setFeedback({
      variant: "success",
      title: targetPrefix
        ? `Access code ${targetPrefix} revoked`
        : "Access code revoked",
      message:
        result?.message ||
        "Access code revoked successfully. Any previously registered schools remain unaffected.",
    });
    if (typeof onRetry === "function") {
      onRetry();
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
              <P12 className={styles.scopePillText}>Issuer-Isolated Credentials</P12>
            </span>
          </div>
          <H2B className={styles.heading}>School Access Codes</H2B>
          <P14 className={styles.subtitle}>
            Generate and manage controlled registration codes that allow schools to
            access the AcademixHive registration process.
          </P14>
        </div>

        <div className={styles.headerActions}>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setFeedback(null);
              setIsGenerateOpen(true);
            }}
            className={styles.generateBtn}
          >
            Generate Access Code
          </Button>
        </div>
      </header>

      <AccessCodesSummaryGrid summary={summary} isLoading={isLoading} />

      <section className={styles.contextCard} aria-label="School registration integration">
        <div className={styles.contextCopy}>
          <P14B className={styles.contextTitle}>How Schools Redeem Access Codes</P14B>
          <P12 className={styles.contextBody}>
            Prospective schools enter a valid access code on the public school
            registration form (<code>/apply</code>) or submit it via{" "}
            <code>POST /api/school-registrations/register</code>. Valid codes bypass
            pending manual approval, immediately provision the School and Principal
            account, and assign permanent ownership to your Super Admin account.
          </P12>
        </div>
        <Link to="/apply" className={styles.contextLink}>
          <P12B className={styles.contextLinkText}>Open School Registration Page →</P12B>
        </Link>
      </section>

      {feedback?.message && (
        <FormError
          variant={feedback.variant || "success"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load access codes"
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
          <AccessCodesFilters
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onSearchChange={setSearchQuery}
            onStatusFilterChange={onStatusFilterChange}
            onClearFilters={handleClearFilters}
            onRefresh={onRetry}
            isRefreshing={isRefreshing}
          />

          <AccessCodesTable
            codes={filteredItems}
            totalServerItems={pagination.total ?? safeItems.length}
            hasSearchQuery={Boolean(searchQuery.trim())}
            hasStatusFilter={Boolean(statusFilter)}
            currentUser={currentUser}
            isLoading={isLoading}
            onClearFilters={handleClearFilters}
            onOpenGenerate={() => {
              setFeedback(null);
              setIsGenerateOpen(true);
            }}
            onViewDetails={(code) => setSelectedCodeId(code.id)}
            onRequestRevoke={(code) => setRevokeTarget(code)}
          />

          <AccessCodesPagination
            page={pagination.page ?? 1}
            perPage={pagination.per_page ?? 20}
            total={pagination.total ?? 0}
            totalPages={pagination.total_pages ?? 1}
            onPageChange={onPageChange}
            onPerPageChange={onPerPageChange}
          />
        </>
      )}

      {isGenerateOpen && (
        <GenerateAccessCodeModal
          isOpen
          onClose={() => setIsGenerateOpen(false)}
          onGenerated={handleGenerated}
        />
      )}

      {selectedCodeId !== null && (
        <AccessCodeDetailsModal
          codeId={selectedCodeId}
          isOpen
          currentUser={currentUser}
          refreshKey={detailsRefreshKey}
          onClose={() => setSelectedCodeId(null)}
          onRequestRevoke={(detail) => setRevokeTarget(detail)}
        />
      )}

      {revokeTarget && (
        <RevokeAccessCodeModal
          key={revokeTarget.id}
          code={revokeTarget}
          isOpen
          onCancel={() => setRevokeTarget(null)}
          onRevoked={handleRevoked}
        />
      )}
    </div>
  );
}

export default AccessCodes;
