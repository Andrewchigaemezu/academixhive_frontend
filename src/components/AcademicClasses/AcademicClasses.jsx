import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ALLOWED_CLASS_LEVELS } from "../../api/academicSetupApi";
import { H4B } from "../../utilities/H4";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import ClassFormModal from "./ClassFormModal";
import styles from "./AcademicClasses.module.css";

function AcademicClasses({
  sessions = [],
  selectedSession = null,
  classes = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isMutating = false,
  feedback = null,
  onSelectSession,
  onCreateClass,
  onUpdateClass,
  onDeleteClass,
  onRetry,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [modalState, setModalState] = useState(null);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState(null);

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeClasses = useMemo(
    () => (Array.isArray(classes) ? classes : []),
    [classes]
  );

  // Group arms by level in canonical progression order for quick inspection
  const levelSummaries = useMemo(() => {
    const map = new Map();
    for (const item of safeClasses) {
      if (!item?.level) {
        continue;
      }
      if (!map.has(item.level)) {
        map.set(item.level, []);
      }
      map.get(item.level).push(item);
    }

    return ALLOWED_CLASS_LEVELS.filter((lvl) => map.has(lvl)).map((lvl) => ({
      level: lvl,
      arms: map.get(lvl),
    }));
  }, [safeClasses]);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeClasses.filter((cls) => {
      if (levelFilter && cls?.level !== levelFilter) {
        return false;
      }
      if (q) {
        const matchLevel = String(cls?.level || "").toLowerCase().includes(q);
        const matchArm = String(cls?.arm || "").toLowerCase().includes(q);
        if (!matchLevel && !matchArm) {
          return false;
        }
      }
      return true;
    });
  }, [safeClasses, searchQuery, levelFilter]);

  async function handleModalSubmit(payload) {
    if (modalState?.mode === "edit" && modalState.schoolClass?.id) {
      await onUpdateClass(modalState.schoolClass.id, payload);
    } else if (selectedSession?.id) {
      await onCreateClass({
        academic_session_id: selectedSession.id,
        ...payload,
      });
    }
    setModalState(null);
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteClass?.id) {
      return;
    }
    await onDeleteClass(confirmDeleteClass);
    setConfirmDeleteClass(null);
  }

  if (safeSessions.length === 0 && !isLoading && !errorMessage) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Create an Academic Session first</H4B>
        <P14 className={styles.emptyBody}>
          Classes and class arms are scoped to an academic session in AcademixHive.
          Create an academic session before adding classes.
        </P14>
        <Link to="/dashboard/academic/sessions" className={styles.ctaLink}>
          <P14B className={styles.ctaLinkText}>Go to Academic Sessions</P14B>
        </Link>
      </section>
    );
  }

  return (
    <div className={styles.container}>
      {feedback?.message && (
        <FormError
          variant={feedback.type === "success" ? "success" : "error"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      <div className={styles.toolbarCard}>
        <div className={styles.sessionPicker}>
          <label htmlFor="classes-session-select" className={styles.pickerLabel}>
            <P12B className={styles.pickerLabelText}>Session:</P12B>
          </label>
          <select
            id="classes-session-select"
            value={selectedSession?.id || ""}
            onChange={(event) => onSelectSession(Number(event.target.value))}
            className={styles.sessionSelect}
          >
            {safeSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.is_active ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.filterInputs}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search level or arm..."
            aria-label="Search classes and arms"
            className={styles.searchInput}
          />
          <select
            aria-label="Filter by class level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className={styles.levelSelect}
          >
            <option value="">All Levels</option>
            {ALLOWED_CLASS_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.toolbarActions}>
          <Button
            type="button"
            variant="secondary"
            isLoading={isRefreshing}
            loadingText="Refreshing..."
            onClick={onRetry}
            className={styles.compactBtn}
          >
            Refresh
          </Button>
          {selectedSession && (
            <Button
              type="button"
              variant="primary"
              onClick={() =>
                setModalState({
                  mode: "create",
                  schoolClass: null,
                  defaultLevel: levelFilter || ALLOWED_CLASS_LEVELS[0],
                })
              }
              className={styles.compactBtn}
            >
              + New Class / Arm
            </Button>
          )}
        </div>
      </div>

      {levelSummaries.length > 0 && (
        <section
          className={styles.summaryStrip}
          aria-label="Class levels and arm groupings"
        >
          {levelSummaries.map((group) => (
            <div key={group.level} className={styles.levelGroupCard}>
              <div className={styles.levelGroupTop}>
                <P14B className={styles.levelGroupName}>{group.level}</P14B>
                <button
                  type="button"
                  onClick={() =>
                    setModalState({
                      mode: "create",
                      schoolClass: null,
                      defaultLevel: group.level,
                    })
                  }
                  className={styles.quickAddArmBtn}
                >
                  <P12B className={styles.quickAddArmText}>+ Arm</P12B>
                </button>
              </div>
              <div className={styles.armChips}>
                {group.arms.map((armObj) => (
                  <span key={armObj.id} className={styles.armChip}>
                    <P12B className={styles.armChipText}>{armObj.arm}</P12B>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load classes"
            message={errorMessage}
          />
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : isLoading && safeClasses.length === 0 ? (
        <div className={styles.skeletonStack} aria-label="Loading classes">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className={styles.skeletonRow} />
          ))}
        </div>
      ) : safeClasses.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>
            No classes created for {selectedSession?.name}
          </H4B>
          <P14 className={styles.emptyBody}>
            Each class pairs a standard level (Primary 1–SS 3) with an arm designation
            (such as A, B, Gold, or Science).
          </P14>
          {selectedSession && (
            <Button
              type="button"
              variant="primary"
              onClick={() =>
                setModalState({
                  mode: "create",
                  schoolClass: null,
                  defaultLevel: ALLOWED_CLASS_LEVELS[0],
                })
              }
            >
              Create First Class Arm
            </Button>
          )}
        </section>
      ) : filteredClasses.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>No matching classes</H4B>
          <P14 className={styles.emptyBody}>
            Clear the level or search filter to view all classes in {selectedSession?.name}.
          </P14>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSearchQuery("");
              setLevelFilter("");
            }}
          >
            Reset Filters
          </Button>
        </section>
      ) : (
        <section className={styles.tableCard} aria-label="Classes and arms list">
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">
                    <P12B className={styles.thText}>Level</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Arm</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Full Label</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Session</P12B>
                  </th>
                  <th scope="col" className={styles.actionsHeader}>
                    <P12B className={styles.thText}>Actions</P12B>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredClasses.map((cls) => (
                  <tr key={cls.id} className={styles.row}>
                    <td>
                      <P14B className={styles.entityName}>{cls.level}</P14B>
                    </td>
                    <td>
                      <span className={styles.armPill}>
                        <P12B className={styles.armPillText}>{cls.arm}</P12B>
                      </span>
                    </td>
                    <td>
                      <P14 className={styles.cellText}>
                        {cls.level} {cls.arm}
                      </P14>
                    </td>
                    <td>
                      <P14 className={styles.cellText}>
                        {selectedSession?.name || `Session #${cls.academic_session_id}`}
                      </P14>
                    </td>
                    <td className={styles.actionsCell}>
                      <div className={styles.actionGroup}>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            setModalState({
                              mode: "edit",
                              schoolClass: cls,
                              defaultLevel: cls.level,
                            })
                          }
                          className={styles.rowBtn}
                        >
                          <P12B className={styles.rowBtnText}>Edit</P12B>
                        </button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => setConfirmDeleteClass(cls)}
                          className={`${styles.rowBtn} ${styles.dangerBtn}`}
                        >
                          <P12B className={styles.rowBtnText}>Delete</P12B>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ClassFormModal
        isOpen={Boolean(modalState)}
        mode={modalState?.mode || "create"}
        parentSession={selectedSession}
        initialSchoolClass={modalState?.schoolClass || null}
        defaultLevel={modalState?.defaultLevel || ALLOWED_CLASS_LEVELS[0]}
        onSubmit={handleModalSubmit}
        onClose={() => setModalState(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteClass)}
        title={`Delete ${confirmDeleteClass?.level} ${confirmDeleteClass?.arm}?`}
        message="Deletion only succeeds if no student placements, teacher assignments, class subject offerings, score suspensions, or result runs reference this class."
        confirmLabel="Delete Class"
        confirmVariant="danger"
        isSubmitting={isMutating}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteClass(null)}
      />
    </div>
  );
}

export default AcademicClasses;
