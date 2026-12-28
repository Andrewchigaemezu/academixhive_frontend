import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import styles from "./AvailableSubjectsPane.module.css";

function AvailableSubjectsPane({
  subjects = [],
  offeredSubjectIds = [],
  isDisabled = false,
  onAddSubject,
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const activeSubjects = useMemo(
    () =>
      (Array.isArray(subjects) ? subjects : []).filter(
        (s) => s?.is_active !== false
      ),
    [subjects]
  );

  const offeredSet = useMemo(
    () => new Set(Array.isArray(offeredSubjectIds) ? offeredSubjectIds : []),
    [offeredSubjectIds]
  );

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return activeSubjects;
    }
    return activeSubjects.filter(
      (s) =>
        String(s?.name || "").toLowerCase().includes(q) ||
        String(s?.code || "").toLowerCase().includes(q)
    );
  }, [activeSubjects, searchQuery]);

  return (
    <section
      className={styles.paneCard}
      aria-labelledby="available-subjects-heading"
    >
      <div className={styles.header}>
        <div>
          <H4B id="available-subjects-heading" className={styles.title}>
            School Subject Catalogue
          </H4B>
          <P12 className={styles.subtitle}>
            Active subjects from the current school’s curriculum ({activeSubjects.length}).
          </P12>
        </div>
      </div>

      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search catalogue by name or code..."
        aria-label="Search available school subjects"
        className={styles.searchInput}
      />

      {activeSubjects.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>No active subjects in catalogue</P14B>
          <P12 className={styles.emptyBody}>
            Add subjects in the Subjects tab before assigning them to classes.
          </P12>
          <Link to="/dashboard/academic/subjects" className={styles.emptyLink}>
            <P12B className={styles.emptyLinkText}>Manage Subjects →</P12B>
          </Link>
        </div>
      ) : filteredSubjects.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>No matching subjects</P14B>
          <P12 className={styles.emptyBody}>
            No active catalogue subjects match “{searchQuery}”.
          </P12>
        </div>
      ) : (
        <ul className={styles.list}>
          {filteredSubjects.map((subject) => {
            const isAdded = offeredSet.has(subject.id);

            return (
              <li key={subject.id} className={styles.listItem}>
                <div className={styles.subjectInfo}>
                  <P14B className={styles.subjectName}>{subject.name}</P14B>
                  {subject.code && (
                    <span className={styles.codePill}>
                      <P12 className={styles.codeText}>{subject.code}</P12>
                    </span>
                  )}
                </div>

                {isAdded ? (
                  <span className={styles.addedBadge}>
                    <P12B className={styles.addedBadgeText}>Offered</P12B>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => onAddSubject(subject.id)}
                    className={styles.addBtn}
                  >
                    <P12B className={styles.addBtnText}>+ Add</P12B>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default AvailableSubjectsPane;
