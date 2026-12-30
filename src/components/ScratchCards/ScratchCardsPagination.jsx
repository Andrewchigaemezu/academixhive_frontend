import P12, { P12B } from "../../utilities/P12";
import styles from "./ScratchCardsPagination.module.css";

function ScratchCardsPagination({
  page = 1,
  perPage = 50,
  loadedCount = 0,
  hasNextPage = false,
  isLoading = false,
  onPageChange,
  onPerPageChange,
}) {
  if (loadedCount === 0 && page === 1) {
    return null;
  }

  const startIdx = loadedCount > 0 ? (page - 1) * perPage + 1 : 0;
  const endIdx = loadedCount > 0 ? (page - 1) * perPage + loadedCount : 0;

  return (
    <nav
      className={styles.paginationBar}
      aria-label="Scratch cards pagination"
    >
      <div className={styles.rangeGroup}>
        <P12 className={styles.rangeText}>
          {loadedCount > 0 ? (
            <>
              Page <strong className={styles.rangeStrong}>{page}</strong> • Showing{" "}
              <strong className={styles.rangeStrong}>{startIdx}</strong>–
              <strong className={styles.rangeStrong}>{endIdx}</strong>
            </>
          ) : (
            <>
              Page <strong className={styles.rangeStrong}>{page}</strong> • No more records
            </>
          )}
        </P12>

        <div className={styles.pageSizeGroup}>
          <label htmlFor="scratch-cards-per-page" className={styles.pageSizeLabel}>
            <P12 className={styles.rangeText}>Per page:</P12>
          </label>
          <select
            id="scratch-cards-per-page"
            value={perPage}
            disabled={isLoading}
            onChange={(event) => onPerPageChange(Number(event.target.value))}
            className={styles.pageSizeSelect}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {(page > 1 || hasNextPage) && (
        <div className={styles.pageButtons}>
          <button
            type="button"
            disabled={isLoading || page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={styles.pageBtn}
          >
            <P12B className={styles.pageBtnText}>Previous</P12B>
          </button>

          <span className={styles.currentPageChip}>
            <P12B className={styles.currentPageText}>Page {page}</P12B>
          </span>

          <button
            type="button"
            disabled={isLoading || !hasNextPage}
            onClick={() => onPageChange(page + 1)}
            className={styles.pageBtn}
          >
            <P12B className={styles.pageBtnText}>Next</P12B>
          </button>
        </div>
      )}
    </nav>
  );
}

export default ScratchCardsPagination;
