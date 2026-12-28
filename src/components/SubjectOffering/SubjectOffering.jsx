import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import AvailableSubjectsPane from "./AvailableSubjectsPane";
import OfferedSubjectsPane from "./OfferedSubjectsPane";
import SubjectOfferingFilters from "./SubjectOfferingFilters";
import SubjectOfferingSummary from "./SubjectOfferingSummary";
import styles from "./SubjectOffering.module.css";

function arraysEqual(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((val, idx) => val === b[idx]);
}

function SubjectOffering({
  sessions = [],
  selectedSession = null,
  terms = [],
  selectedTerm = null,
  classes = [],
  selectedClass = null,
  subjects = [],
  offerings = [],
  errorMessage = "",
  isLoading = false,
  isRefreshing = false,
  isSaving = false,
  feedback = null,
  onSelectSession,
  onSelectTerm,
  onSelectClass,
  onSaveOfferings,
  onClearAllOfferings,
  onRetry,
}) {
  const [levelFilter, setLevelFilter] = useState("");
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeTerms = Array.isArray(terms) ? terms : [];
  const safeClasses = Array.isArray(classes) ? classes : [];
  const safeSubjects = useMemo(
    () => (Array.isArray(subjects) ? subjects : []),
    [subjects]
  );
  const safeOfferings = useMemo(
    () => (Array.isArray(offerings) ? offerings : []),
    [offerings]
  );

  const activeOfferings = useMemo(
    () => safeOfferings.filter((o) => o?.is_active !== false),
    [safeOfferings]
  );
  const inactiveOfferings = useMemo(
    () => safeOfferings.filter((o) => o?.is_active === false),
    [safeOfferings]
  );

  const savedActiveSubjectIds = useMemo(
    () => activeOfferings.map((o) => o.subject_id),
    [activeOfferings]
  );

  const contextKey = useMemo(() => {
    const activeToken = savedActiveSubjectIds.join(",");
    return `${selectedSession?.id || ""}:${selectedTerm?.id || ""}:${
      selectedClass?.id || ""
    }:${activeToken}`;
  }, [selectedSession?.id, selectedTerm?.id, selectedClass?.id, savedActiveSubjectIds]);

  const [draftState, setDraftState] = useState({
    contextKey: "",
    subjectIds: [],
  });

  const draftSubjectIds =
    draftState.contextKey === contextKey
      ? draftState.subjectIds
      : savedActiveSubjectIds;

  const isDirty = !arraysEqual(draftSubjectIds, savedActiveSubjectIds);

  const subjectById = useMemo(() => {
    const map = new Map();
    for (const s of safeSubjects) {
      map.set(s.id, s);
    }
    return map;
  }, [safeSubjects]);

  const activeOfferingBySubjectId = useMemo(() => {
    const map = new Map();
    for (const o of activeOfferings) {
      map.set(o.subject_id, o);
    }
    return map;
  }, [activeOfferings]);

  const offeredDisplayItems = useMemo(() => {
    const savedSet = new Set(savedActiveSubjectIds);
    return draftSubjectIds.map((subjectId) => {
      const subject = subjectById.get(subjectId);
      const existing = activeOfferingBySubjectId.get(subjectId);
      return {
        subject_id: subjectId,
        subject_name:
          subject?.name || existing?.subject_name || "Unknown subject",
        subject_code: subject?.code ?? existing?.subject_code ?? null,
        isNewInDraft: !savedSet.has(subjectId),
      };
    });
  }, [draftSubjectIds, savedActiveSubjectIds, subjectById, activeOfferingBySubjectId]);

  const inactiveDisplayItems = useMemo(() => {
    const draftSet = new Set(draftSubjectIds);
    return inactiveOfferings.filter((o) => !draftSet.has(o.subject_id));
  }, [inactiveOfferings, draftSubjectIds]);

  function updateDraft(nextIds) {
    setDraftState({
      contextKey,
      subjectIds: nextIds,
    });
  }

  function handleAddSubject(subjectId) {
    if (draftSubjectIds.includes(subjectId)) {
      return;
    }
    updateDraft([...draftSubjectIds, subjectId]);
  }

  function handleMoveUp(index) {
    if (index <= 0 || index >= draftSubjectIds.length) {
      return;
    }
    const next = [...draftSubjectIds];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    updateDraft(next);
  }

  function handleMoveDown(index) {
    if (index < 0 || index >= draftSubjectIds.length - 1) {
      return;
    }
    const next = [...draftSubjectIds];
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    updateDraft(next);
  }

  function handleRemoveSubject(subjectId) {
    updateDraft(draftSubjectIds.filter((id) => id !== subjectId));
  }

  function handleLevelFilterChange(nextLevel) {
    setLevelFilter(nextLevel);
    if (nextLevel) {
      const firstMatch = safeClasses.find((c) => c.level === nextLevel);
      if (firstMatch && firstMatch.id !== selectedClass?.id) {
        onSelectClass(firstMatch.id);
      }
    }
  }

  async function handleSaveClick() {
    if (draftSubjectIds.length === 0) {
      if (activeOfferings.length > 0) {
        setConfirmClearAllOpen(true);
      }
      return;
    }
    await onSaveOfferings(draftSubjectIds);
  }

  async function handleConfirmClearAll() {
    await onClearAllOfferings(activeOfferings);
    setConfirmClearAllOpen(false);
  }

  if (!isLoading && !errorMessage && safeSessions.length === 0) {
    return (
      <section className={styles.emptyCard}>
        <H4B className={styles.emptyTitle}>Create an Academic Session first</H4B>
        <P14 className={styles.emptyBody}>
          Subject offerings require an academic session, term, and class. Start by
          creating an academic session.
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

      <SubjectOfferingFilters
        sessions={safeSessions}
        selectedSession={selectedSession}
        terms={safeTerms}
        selectedTerm={selectedTerm}
        classes={safeClasses}
        selectedClass={selectedClass}
        levelFilter={levelFilter}
        onSelectSession={onSelectSession}
        onSelectTerm={onSelectTerm}
        onLevelFilterChange={handleLevelFilterChange}
        onSelectClass={onSelectClass}
        onRefresh={onRetry}
        isRefreshing={isRefreshing}
      />

      {errorMessage ? (
        <div className={styles.errorBox}>
          <FormError
            variant="error"
            title="Unable to load subject offerings"
            message={errorMessage}
          />
          <Button type="button" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : !isLoading && safeTerms.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>
            No terms in {selectedSession?.name}
          </H4B>
          <P14 className={styles.emptyBody}>
            Subject offerings are assigned per academic term. Add at least one term in{" "}
            {selectedSession?.name} to configure class offerings.
          </P14>
          <Link
            to={`/dashboard/academic/terms?sessionId=${selectedSession?.id}`}
            className={styles.ctaLink}
          >
            <P14B className={styles.ctaLinkText}>Add Academic Terms</P14B>
          </Link>
        </section>
      ) : !isLoading && safeClasses.length === 0 ? (
        <section className={styles.emptyCard}>
          <H4B className={styles.emptyTitle}>
            No classes in {selectedSession?.name}
          </H4B>
          <P14 className={styles.emptyBody}>
            Create classes and arms for {selectedSession?.name} before configuring their
            subject offerings.
          </P14>
          <Link
            to={`/dashboard/academic/classes?sessionId=${selectedSession?.id}`}
            className={styles.ctaLink}
          >
            <P14B className={styles.ctaLinkText}>Create Classes & Arms</P14B>
          </Link>
        </section>
      ) : isLoading ? (
        <div className={styles.skeletonGrid} aria-label="Loading subject offerings">
          <div className={styles.skeletonPane} />
          <div className={styles.skeletonPane} />
        </div>
      ) : (
        <>
          <SubjectOfferingSummary
            totalOffered={draftSubjectIds.length}
            selectedClass={selectedClass}
            selectedTerm={selectedTerm}
            selectedSession={selectedSession}
            isDirty={isDirty}
          />

          <div className={styles.workspaceGrid}>
            <AvailableSubjectsPane
              subjects={safeSubjects}
              offeredSubjectIds={draftSubjectIds}
              isDisabled={isSaving || !selectedClass || !selectedTerm}
              onAddSubject={handleAddSubject}
            />

            <OfferedSubjectsPane
              selectedClass={selectedClass}
              offeredSubjects={offeredDisplayItems}
              inactiveOfferings={inactiveDisplayItems}
              isDirty={isDirty}
              isSaving={isSaving}
              onMoveUp={handleMoveUp}
              onMoveDown={handleMoveDown}
              onRemoveSubject={handleRemoveSubject}
              onRestoreSubject={handleAddSubject}
              onSaveChanges={handleSaveClick}
              onDiscardChanges={() =>
                updateDraft(savedActiveSubjectIds)
              }
            />
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={confirmClearAllOpen}
        title="Remove all offered subjects?"
        message={`This will deactivate all ${activeOfferings.length} subject offering(s) for ${
          selectedClass ? `${selectedClass.level} ${selectedClass.arm}` : "this class"
        } in ${selectedTerm?.name || "this term"}, along with any active teacher assignments for them.`}
        confirmLabel="Remove All Offerings"
        confirmVariant="danger"
        isSubmitting={isSaving}
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearAllOpen(false)}
      />
    </div>
  );
}

export default SubjectOffering;
