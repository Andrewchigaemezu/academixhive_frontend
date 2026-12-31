import { useMemo, useState } from "react";
import {
  filterAndSortReportEntries,
  formatPositionLabel,
  formatReportValue,
} from "../../api/reportsApi";
import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import RunStatusBadge from "../Results/RunStatusBadge";
import MasterSheetStudentModal from "./MasterSheetStudentModal";
import styles from "./MasterSheetView.module.css";

function getSubjectResultForStudent(student, subject) {
  if (!student || !subject || !Array.isArray(student.subject_results)) {
    return null;
  }
  return (
    student.subject_results.find(
      (item) =>
        item.class_subject_offering_id === subject.class_subject_offering_id ||
        item.subject_id === subject.subject_id
    ) || null
  );
}

function MasterSheetView({
  data = null,
  isLoading = false,
  hasSelectedContext = false,
  hasError = false,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [accessFilter, setAccessFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [inspectedStudent, setInspectedStudent] = useState(null);

  const subjects = useMemo(
    () => (Array.isArray(data?.subjects) ? data.subjects : []),
    [data]
  );
  const rawStudents = useMemo(
    () => (Array.isArray(data?.students) ? data.students : []),
    [data]
  );

  const visibleStudents = useMemo(
    () =>
      filterAndSortReportEntries(rawStudents, {
        searchQuery,
        accessFilter,
        sortBy,
      }),
    [rawStudents, searchQuery, accessFilter, sortBy]
  );

  if (isLoading) {
    return (
      <section className={styles.card} aria-label="Loading master sheet">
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
            Select an academic context to view Master Sheet
          </P14B>
          <P14 className={styles.emptyBody}>
            Choose an Academic Session, Academic Term, and Class above to load the
            authoritative Master Sheet assessment ledger.
          </P14>
        </div>
      </section>
    );
  }

  if (!data) {
    return null;
  }

  const run = data.run || {};
  const caWeight = run.ca_weight ?? "—";
  const examWeight = run.exam_weight ?? "—";
  const classLabel = `${data.school_class?.level || ""} ${
    data.school_class?.arm || ""
  }`.trim();
  const accessBlockedCount = rawStudents.filter(
    (s) => Boolean(s?.is_access_blocked)
  ).length;

  if (rawStudents.length === 0) {
    return (
      <section className={styles.card}>
        <div className={styles.emptyState}>
          <P14B className={styles.emptyTitle}>
            No student results in this Master Sheet
          </P14B>
          <P14 className={styles.emptyBody}>
            The active computation run (Version {run.computation_version || 1}) for{" "}
            {classLabel || "this class"} currently contains 0 student term results.
          </P14>
        </div>
      </section>
    );
  }

  return (
    <div className={styles.stack}>
      <section
        className={styles.kpiGrid}
        aria-label="Master sheet computation run metadata"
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
          <P12B className={styles.kpiLabel}>Students in Ledger</P12B>
          <H3B className={styles.kpiValue}>{rawStudents.length}</H3B>
          <P12 className={styles.kpiCaption}>
            Run student count: {formatReportValue(run.student_count)}
          </P12>
        </article>

        <article className={styles.kpiCard}>
          <P12B className={styles.kpiLabel}>Subject Offerings</P12B>
          <H3B className={styles.kpiValue}>{subjects.length}</H3B>
          <P12 className={styles.kpiCaption}>
            Weights: CA {caWeight}% / Exam {examWeight}% • Divisor:{" "}
            {formatReportValue(run.divisor)}
          </P12>
        </article>

        <article className={styles.kpiCard}>
          <P12B className={styles.kpiLabel}>Public Access Status</P12B>
          <H3B className={styles.kpiValue}>
            {accessBlockedCount} blocked
          </H3B>
          <P12 className={styles.kpiCaption}>
            {rawStudents.length - accessBlockedCount} allowed for checking
          </P12>
        </article>
      </section>

      <section
        className={styles.toolbarCard}
        aria-label="Master sheet search and sort tools"
      >
        <div className={styles.toolbarRow}>
          <div className={styles.searchWrap}>
            <label htmlFor="mastersheet-search" className={styles.srOnly}>
              Filter students in master sheet by name or registration number
            </label>
            <input
              id="mastersheet-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filter ledger by student name or registration number..."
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
              <option value="all">All Students ({rawStudents.length})</option>
              <option value="unblocked">Access Allowed Only</option>
              <option value="blocked">Access Blocked Only</option>
            </select>

            <select
              aria-label="Sort master sheet rows"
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

      {visibleStudents.length === 0 ? (
        <section className={styles.card}>
          <div className={styles.emptyState}>
            <P14B className={styles.emptyTitle}>
              No matching student records
            </P14B>
            <P14 className={styles.emptyBody}>
              Clear your filter text or access status filter to display all{" "}
              {rawStudents.length} students in this Master Sheet ledger.
            </P14>
          </div>
        </section>
      ) : (
        <section
          className={styles.card}
          aria-label="Authoritative Master Sheet assessment ledger"
        >
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr className={styles.groupHeaderRow}>
                  <th
                    colSpan={4}
                    scope="colgroup"
                    className={`${styles.stickyGroupHead} ${styles.groupHeaderCell}`}
                  >
                    <P12B className={styles.groupHeaderText}>
                      Student Information
                    </P12B>
                  </th>

                  {subjects.map((subj) => (
                    <th
                      key={`grp-${subj.subject_id}`}
                      colSpan={5}
                      scope="colgroup"
                      className={styles.groupHeaderCell}
                    >
                      <P12B className={styles.groupHeaderText}>
                        {subj.code ? `${subj.name} (${subj.code})` : subj.name}
                      </P12B>
                    </th>
                  ))}

                  <th colSpan={6} scope="colgroup" className={styles.groupHeaderCellDark}>
                    <P12B className={styles.groupHeaderText}>
                      Overall Result Summary
                    </P12B>
                  </th>
                </tr>

                <tr className={styles.subHeaderRow}>
                  <th scope="col" className={`${styles.stickyCol} ${styles.colSn}`}>
                    <P12B className={styles.thText}>S/N</P12B>
                  </th>
                  <th scope="col" className={`${styles.stickyCol} ${styles.colReg}`}>
                    <P12B className={styles.thText}>Reg No.</P12B>
                  </th>
                  <th scope="col" className={`${styles.stickyCol} ${styles.colName}`}>
                    <P12B className={styles.thText}>Student Full Name</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Gender</P12B>
                  </th>

                  {subjects.map((subj) => (
                    <FragmentSubjectHeaders
                      key={`subhdr-${subj.subject_id}`}
                      caWeight={caWeight}
                      examWeight={examWeight}
                    />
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
                    <P12B className={styles.thText}>Access</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Ledger</P12B>
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleStudents.map((student, idx) => (
                  <tr key={student.student_id} className={styles.row}>
                    <td className={`${styles.stickyCol} ${styles.colSn}`}>
                      <P12 className={styles.numText}>{idx + 1}</P12>
                    </td>
                    <td className={`${styles.stickyCol} ${styles.colReg}`}>
                      <P12B className={styles.monoText}>
                        {formatReportValue(student.registration_number)}
                      </P12B>
                    </td>
                    <td className={`${styles.stickyCol} ${styles.colName}`}>
                      <P14B className={styles.studentNameText}>
                        {formatReportValue(
                          student.full_name,
                          `Student #${student.student_id}`
                        )}
                      </P14B>
                    </td>
                    <td>
                      <P12 className={styles.numText}>
                        {formatReportValue(student.gender)}
                      </P12>
                    </td>

                    {subjects.map((subj) => {
                      const sr = getSubjectResultForStudent(student, subj);
                      const isMissing = !sr || sr.is_score_missing;
                      if (isMissing) {
                        return (
                          <FragmentMissingSubjectCells
                            key={`cell-${student.student_id}-${subj.subject_id}`}
                          />
                        );
                      }
                      return (
                        <FragmentSubjectCells
                          key={`cell-${student.student_id}-${subj.subject_id}`}
                          sr={sr}
                        />
                      );
                    })}

                    <td className={styles.numCol}>
                      <P14B className={styles.scoreMain}>
                        {formatReportValue(student.total_score)}
                      </P14B>
                    </td>
                    <td className={styles.numCol}>
                      <P14 className={styles.numText}>
                        {formatReportValue(student.divisor)}
                      </P14>
                    </td>
                    <td className={styles.numCol}>
                      <P14B className={styles.scoreMain}>
                        {formatReportValue(student.final_average)}
                      </P14B>
                    </td>
                    <td className={styles.numCol}>
                      <P12B className={styles.positionText}>
                        {formatPositionLabel(
                          student.position,
                          student.class_size
                        )}
                      </P12B>
                    </td>
                    <td>
                      <span
                        className={`${styles.accessPill} ${
                          student.is_access_blocked
                            ? styles.accessBlocked
                            : styles.accessAllowed
                        }`}
                      >
                        <P12B className={styles.accessText}>
                          {student.is_access_blocked ? "Blocked" : "Allowed"}
                        </P12B>
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setInspectedStudent(student)}
                        className={styles.inspectBtn}
                      >
                        <P12B className={styles.inspectBtnText}>Inspect</P12B>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>

              <tfoot>
                {["highest", "lowest", "average"].map((statKey) => (
                  <tr key={statKey} className={styles.statFooterRow}>
                    <td
                      colSpan={4}
                      className={`${styles.stickyCol} ${styles.colFooterLabel}`}
                    >
                      <P12B className={styles.statLabelText}>
                        {statKey === "highest"
                          ? "Class Highest (Subject Total)"
                          : statKey === "lowest"
                            ? "Class Lowest (Subject Total)"
                            : "Class Average (Subject Total)"}
                      </P12B>
                    </td>
                    {subjects.map((subj) => (
                      <td
                        key={`stat-${statKey}-${subj.subject_id}`}
                        colSpan={5}
                        className={styles.statSubjectCell}
                      >
                        <P12B className={styles.statValueText}>
                          {formatReportValue(subj.stats?.[statKey])}
                        </P12B>
                      </td>
                    ))}
                    <td colSpan={6} />
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
        </section>
      )}

      <MasterSheetStudentModal
        student={inspectedStudent}
        caWeight={caWeight}
        examWeight={examWeight}
        onClose={() => setInspectedStudent(null)}
      />
    </div>
  );
}

function FragmentSubjectHeaders({ caWeight, examWeight }) {
  return (
    <>
      <th scope="col" className={styles.subColNum}>
        <P12B className={styles.thText}>CA ({caWeight})</P12B>
      </th>
      <th scope="col" className={styles.subColNum}>
        <P12B className={styles.thText}>Exam ({examWeight})</P12B>
      </th>
      <th scope="col" className={styles.subColNum}>
        <P12B className={styles.thText}>Total</P12B>
      </th>
      <th scope="col" className={styles.subColCenter}>
        <P12B className={styles.thText}>Grade</P12B>
      </th>
      <th scope="col" className={styles.subColRemark}>
        <P12B className={styles.thText}>Remark</P12B>
      </th>
    </>
  );
}

function FragmentMissingSubjectCells() {
  return (
    <>
      <td colSpan={5} className={styles.missingSpanCell}>
        <span className={styles.missingChip}>
          <P12 className={styles.missingText}>Score Missing</P12>
        </span>
      </td>
    </>
  );
}

function FragmentSubjectCells({ sr }) {
  return (
    <>
      <td className={styles.subCellNum}>
        <P12 className={styles.numText}>{formatReportValue(sr.ca_score)}</P12>
      </td>
      <td className={styles.subCellNum}>
        <P12 className={styles.numText}>{formatReportValue(sr.exam_score)}</P12>
      </td>
      <td className={styles.subCellNum}>
        <P14B className={styles.scoreMain}>
          {formatReportValue(sr.total_score)}
        </P14B>
      </td>
      <td className={styles.subCellCenter}>
        <span className={styles.gradeBadge}>
          <P12B className={styles.gradeText}>{formatReportValue(sr.grade)}</P12B>
        </span>
      </td>
      <td className={styles.subCellRemark}>
        <P12 className={styles.numText}>{formatReportValue(sr.remark)}</P12>
      </td>
    </>
  );
}

export default MasterSheetView;
