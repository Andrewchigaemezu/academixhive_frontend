import { MAX_BULK_STUDENTS } from "../../api/studentsApi";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./BulkStudentActions.module.css";

function BulkStudentActions({
  selectedCount = 0,
  isMutating = false,
  onClearSelection,
  onRequestBulkDeactivate,
  onRequestBulkReactivate,
}) {
  if (selectedCount <= 0) {
    return null;
  }

  const exceedsLimit = selectedCount > MAX_BULK_STUDENTS;

  return (
    <section
      className={styles.bar}
      aria-label="Bulk student status actions"
      role="region"
    >
      <div className={styles.summary}>
        <P14B className={styles.countText}>
          {selectedCount} student{selectedCount === 1 ? "" : "s"} selected
        </P14B>
        <P12
          className={`${styles.hintText} ${
            exceedsLimit ? styles.limitExceeded : ""
          }`}
        >
          {exceedsLimit
            ? `Maximum ${MAX_BULK_STUDENTS} students per bulk request. Deselect ${
                selectedCount - MAX_BULK_STUDENTS
              } to proceed.`
            : `Bulk actions support up to ${MAX_BULK_STUDENTS} students per request.`}
        </P12>
      </div>

      <div className={styles.actions}>
        <Button
          type="button"
          variant="ghost"
          disabled={isMutating}
          onClick={onClearSelection}
          className={styles.btn}
        >
          <P12B className={styles.btnText}>Clear Selection</P12B>
        </Button>

        <Button
          type="button"
          variant="secondary"
          disabled={isMutating || exceedsLimit}
          onClick={onRequestBulkDeactivate}
          className={`${styles.btn} ${styles.deactivateBtn}`}
        >
          Bulk Deactivate
        </Button>

        <Button
          type="button"
          variant="primary"
          disabled={isMutating || exceedsLimit}
          onClick={onRequestBulkReactivate}
          className={`${styles.btn} ${styles.reactivateBtn}`}
        >
          Bulk Reactivate
        </Button>
      </div>
    </section>
  );
}

export default BulkStudentActions;
