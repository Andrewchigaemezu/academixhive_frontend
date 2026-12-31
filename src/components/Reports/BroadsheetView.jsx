import { useMemo, useState } from "react";
import {
  BROADSHEET_DETAIL_LEVELS,
  filterAndSortReportEntries,
  formatPositionLabel,
  formatReportValue,
} from "../../api/reportsApi";
import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import RunStatusBadge from "../Results/RunStatusBadge";
import styles from "./BroadsheetView.module.css";

function getScoreEntryForColumn(row, column) {
  if (!row || !column) {
    return null;
  }
  const byKey = row.scores?.[String(column.subject_id)];
  if (byKey) {
    return byKey;
  }
  if (Array.isArray(row.subject_scores)) {
    return (
      row.subject_scores.find(
        (item) =>
          item.subject_id === column.subject_id ||
          item.class_subject_offering_id === column.class_subject_offering_id
      ) || null
    );
  }
  return null;
}

function BroadsheetView({
  data = null,
  isLoading = false,
  hasSelectedContext = false,
  hasError = false,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [accessFilter, setAccessFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  const columns = useMemo(
    () => (Array.isArray(data?.columns) ? data.columns : []),
    [data]
  );
  const rawRows = useMemo(
    () => (Array.isArray(data?.rows) ? data.rows : []),
    [data]
  );

  const visibleRows = useMemo(
    () =>
      filterAndSortReportEntries(rawRows, {
        searchQuery,
        accessFilter,
        sortBy,
      }),
    [rawRows, searchQuery, accessFilter, sortBy]
  );

  if (isLoading) {
    return (
      <section className={styles.card} aria-label="Loading broadsheet">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      </section>
    );
  }

  if (hasError) {
    return null;
  }

  if (!hasSelectedContext) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>
            Select an academic context to view Broadsheet
          </P14B>
          <P14 className={styles.emptyBody}>
            Choose an Academic Session, Academic Term, and Class above (plus
            Summary or Full detail level) to load the tabular Broadsheet matrix.
          </P14>
        </div>
      </section>
    );
  }

  if (!data) {
    return null;
  }

  const run = data.run || {};
  const summary = data.summary || {};
  const isFullDetail = data.detail_level === BROADSHEET_DETAIL_LEVELS.FULL;
  const classLabel = `${data.school_class?.level || ""} ${
    data.school_class?.arm || ""
  }`.trim();

  if (rawRows.length === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>
            No student results in this Broadsheet
          </P14B>
          <P14 className={styles.emptyBody}>
            The active computation run (Version {run.computation_version || 1}) for{" "}
            {classLabel || "this class"} currently contains 0 student records.
          </P14>
        </div>
      </section>
    );
  }

  return (
    <div className={styles.stack}>
      <section
        className={styles.kpiGrid}
        aria-label="Broadsheet summary statistics"
      >
        <article className={styles.kpiCard}>
          <P12B className={styles.kpiLabel}>Computation Run</P12B>
          <div className={styles.runMetaRow}>
            <H3B className={styles.kpiValue}>
              v{formatReportValue(run.computation_version, "1")}
            </H3B>
            <RunStatusBadge status={run.status} />
          </div>
          <P12 className={styles.kpiCaption}>
            {classLabel} • {data.academic_session?.name} •{" "}
            {data.academic_term?.name}
          </P12>
        </article>

        <article className={styles.kpiCard}>
          <P12B className={styles.kpiLabel}>Students</P12B>
          <H3B className={styles.kpiValue}>
            {formatReportValue(summary.student_count ?? rawRows.length, "0")}
          </H3B>
          <P12 className={styles.kpiCaption}>
            Divisor: {formatReportValue(run.divisor)}
          </P12>
        </article>

        <article className={styles.kpiCard}>
          <P12B className={styles.kpiLabel}>Offered Subjects</P12B>
          <H3B className={styles.kpiValue}>
            {formatReportValue(summary.subject_count ?? columns.length, "0")}
          </H3B>
          <P12 className={styles.kpiCaption}>
            Detail level: {isFullDetail ? "Full" : "Summary"}
          </P12>
        </article>

        <article className={styles.kpiCard}>
          <P12B className={styles.kpiLabel}>Class Average</P12B>
          <H3B className={styles.kpiValue}>
            {summary.class_average !== null &&
            summary.class_average !== undefined
              ? summary.class_average
              : "—"}
          </H3B>
          <P12 className={styles.kpiCaption}>
            CA {formatReportValue(run.ca_weight)}% / Exam{" "}
            {formatReportValue(run.exam_weight)}%
          </P12>
        </article>
      </section>

      <section className={styles.toolbarCard} aria-label="Broadsheet table tools">
        <div className={styles.toolbarRow}>
          <div className={styles.searchWrap}>
            <label htmlFor="broadsheet-search" className={styles.srOnly}>
              Filter students in loaded broadsheet by name or registration number
            </label>
            <input
              id="broadsheet-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filter loaded students by name or registration number..."
              className={styles.searchInput}
            />
          </div>

          <div className={styles.controlsGroup}>
            <select
              aria-label="Filter by student public access status"
              value={accessFilter}
              onChange={(event) => setAccessFilter(event.target.value)}
              className={styles.selectControl}
            >
              <option value="all">All Students ({rawRows.length})</option>
              <option value="unblocked">Access Unblocked Only</option>
              <option value="blocked">Access Blocked Only</option>
            </select>

            <select
              aria-label="Sort broadsheet rows"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className={styles.selectControl}
            >
              <option value="default">Sort: Backend Order</option>
              <option value="position_asc">Sort: Position (1st–Last)</option>
              <option value="average_desc">Sort: Average (High–Low)</option>
              <option value="total_desc">Sort: Total (High–Low)</option>
              <option value="name_asc">Sort: Student Name (A–Z)</option>
            </select>
          </div>
        </div>
      </section>

      {visibleRows.length === 0 ? (
        <section className={styles.card}>
          <div className={styles.emptyState}>
            <P14B className={styles.emptyTitle}>No matching student rows</P14B>
            <P14 className={styles.emptyBody}>
              Clear your student search or access filter to display all{" "}
              {rawRows.length} computed rows in this Broadsheet.
            </P14>
          </div>
        </section>
      ) : (
        <section
          className={styles.card}
          aria-label="Broadsheet academic results matrix"
        >
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={`${styles.stickyCol} ${styles.colSn}`}>
                    <P12B className={styles.thText}>S/N</P12B>
                  </th>
                  <th scope="col" className={`${styles.stickyCol} ${styles.colReg}`}>
                    <P12B className={styles.thText}>Reg No.</P12B>
                  </th>
                  <th scope="col" className={`${styles.stickyCol} ${styles.colName}`}>
                    <P12B className={styles.thText}>Student Name</P12B>
                  </th>

                  {columns.map((col) => (
                    <th
                      key={col.subject_id}
                      scope="col"
                      className={
                        isFullDetail ? styles.subjectThFull : styles.subjectThSummary
                      }
                    >
                      <div className={styles.subjectHeaderCell}>
                        <P12B className={styles.thText}>{col.name}</P12B>
                        {col.code && (
                          <P12 className={styles.thSubtext}>{col.code}</P12>
                        )}
                      </div>
                    </th>
                  ))}

                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>Total</P12B>
                  </th>
                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>Divisor</P12B>
                  </th>
                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>Average</P12B>
                  </th>
                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>Position</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Public Access</P12B>
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleRows.map((row, index) => (
                  <tr key={row.student_id} className={styles.row}>
                    <td className={`${styles.stickyCol} ${styles.colSn}`}>
                      <P12 className={styles.numText}>{index + 1}</P12>
                    </td>
                    <td className={`${styles.stickyCol} ${styles.colReg}`}>
                      <P12B className={styles.monoText}>
                        {formatReportValue(row.registration_number)}
                      </P12B>
                    </td>
                    <td className={`${styles.stickyCol} ${styles.colName}`}>
                      <P14B className={styles.studentNameText}>
                        {formatReportValue(
                          row.full_name,
                          `Student #${row.student_id}`
                        )}
                      </P14B>
                    </td>

                    {columns.map((col) => {
                      const score = getScoreEntryForColumn(row, col);
                      const isMissing = !score || score.is_score_missing;

                      if (isMissing) {
                        return (
                          <td
                            key={`${row.student_id}-${col.subject_id}`}
                            className={styles.scoreCell}
                          >
                            <span className={styles.missingChip}>
                              <P12 className={styles.missingText}>Missing</P12>
                            </span>
                          </td>
                        );
                      }

                      if (!isFullDetail) {
                        return (
                          <td
                            key={`${row.student_id}-${col.subject_id}`}
                            className={styles.scoreCell}
                          >
                            <div className={styles.summaryScoreStack}>
                              <P14B className={styles.scoreMain}>
                                {formatReportValue(score.total_score)}
                              </P14B>
                              <span className={styles.gradeBadge}>
                                <P12B className={styles.gradeText}>
                                  {formatReportValue(score.grade)}
                                </P12B>
                              </span>
                            </div>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={`${row.student_id}-${col.subject_id}`}
                          className={styles.scoreCell}
                        >
                          <div className={styles.fullScoreStack}>
                            <P12 className={styles.fullComponentText}>
                              CA: <strong>{formatReportValue(score.ca_score)}</strong> • Ex:{" "}
                              <strong>{formatReportValue(score.exam_score)}</strong>
                            </P12>
                            <div className={styles.fullTotalRow}>
                              <P14B className={styles.scoreMain}>
                                {formatReportValue(score.total_score)}
                              </P14B>
                              <span className={styles.gradeBadge}>
                                <P12B className={styles.gradeText}>
                                  {formatReportValue(score.grade)}
                                </P12B>
                              </span>
                            </div>
                            {score.remark && (
                              <P12 className={styles.remarkText}>
                                {score.remark}
                              </P12>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    <td className={styles.numCol}>
                      <P14B className={styles.scoreMain}>
                        {formatReportValue(row.total_score)}
                      </P14B>
                    </td>
                    <td className={styles.numCol}>
                      <P14 className={styles.numText}>
                        {formatReportValue(row.divisor)}
                      </P14>
                    </td>
                    <td className={styles.numCol}>
                      <P14B className={styles.scoreMain}>
                        {formatReportValue(row.final_average)}
                      </P14B>
                    </td>
                    <td className={styles.numCol}>
                      <P12B className={styles.positionText}>
                        {formatPositionLabel(row.position, row.class_size)}
                      </P12B>
                    </td>
                    <td>
                      <span
                        className={`${styles.accessPill} ${
                          row.is_access_blocked
                            ? styles.accessBlocked
                            : styles.accessAllowed
                        }`}
                      >
                        <P12B className={styles.accessText}>
                          {row.is_access_blocked ? "Blocked" : "Allowed"}
                        </P12B>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

              <tfoot>
                {["highest", "lowest", "average"].map((statKey) => (
                  <tr key={statKey} className={styles.statFooterRow}>
                    <td
                      colSpan={3}
                      className={`${styles.stickyCol} ${styles.colFooterLabel}`}
                    >
                      <P12B className={styles.statLabelText}>
                        {statKey === "highest"
                          ? "Class Highest"
                          : statKey === "lowest"
                            ? "Class Lowest"
                            : "Subject Average"}
                      </P12B>
                    </td>
                    {columns.map((col) => (
                      <td
                        key={`stat-${statKey}-${col.subject_id}`}
                        className={styles.scoreCell}
                      >
                        <P12B className={styles.statValueText}>
                          {formatReportValue(col.stats?.[statKey])}
                        </P12B>
                      </td>
                    ))}
                    <td colSpan={5} />
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default BroadsheetView;
