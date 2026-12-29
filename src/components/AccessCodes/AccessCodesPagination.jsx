import P12, { P12B } from "../../utilities/P12";
import styles from "./AccessCodesPagination.module.css";

function AccessCodesPagination({
  page = 1,
  perPage = 20,
  total = 0,
  totalPages = 1,
  onPageChange,
  onPerPageChange,
}) {
  if (total === 0) {
    return null;
  }

  const startIdx = (page - 1) * perPage + 1;
  const endIdx = Math.min(page * perPage, total);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      className={styles.paginationBar}
      aria-label="School access codes pagination"
    >
      <div className={styles.rangeGroup}>
        <P12 className={styles.rangeText}>
          Showing <strong className={styles.rangeStrong}>{startIdx}</strong>–
          <strong className={styles.rangeStrong}>{endIdx}</strong> of{" "}
          <strong className={styles.rangeStrong}>{total}</strong> access codes
        </P12>

        <div className={styles.pageSizeGroup}>
          <label htmlFor="access-codes-per-page" className={styles.pageSizeLabel}>
            <P12 className={styles.rangeText}>Per page:</P12>
          </label>
          <select
            id="access-codes-per-page"
            value={perPage}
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

      {totalPages > 1 && (
        <div className={styles.pageButtons}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={styles.pageBtn}
          >
            <P12B className={styles.pageBtnText}>Previous</P12B>
          </button>

          {pageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              aria-current={num === page ? "page" : undefined}
              onClick={() => onPageChange(num)}
              className={`${styles.pageBtn} ${
                num === page ? styles.pageBtnActive : ""
              }`}
            >
              <P12B className={styles.pageBtnText}>{num}</P12B>
            </button>
          ))}

          <button
            type="button"
            disabled={page >= totalPages}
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

export default AccessCodesPagination;
