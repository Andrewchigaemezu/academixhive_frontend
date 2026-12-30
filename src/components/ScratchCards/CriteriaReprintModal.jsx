import { useEffect, useId, useState } from "react";
import { getAcademicClasses, getAcademicTerms } from "../../api/academicSetupApi";
import { normalizeApiError } from "../../api/apiClient";
import { MAX_SCRATCH_CARD_REPRINT_BATCH } from "../../api/scratchCardsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import styles from "./CriteriaReprintModal.module.css";

function CriteriaReprintModal({
  isOpen = false,
  schoolId = null,
  schoolName = "",
  sessions = [],
  reprintLoading = false,
  reprintError = "",
  onClose,
  onSubmitCriteria,
}) {
  const [sessionId, setSessionId] = useState("");
  const [termId, setTermId] = useState("");
  const [classId, setClassId] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);

  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [metaLoading, setMetaLoading] = useState(false);
  const [localError, setLocalError] = useState("");

  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (
        event.key === "Escape" &&
        !reprintLoading &&
        typeof onClose === "function"
      ) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, reprintLoading, onClose]);

  useEffect(() => {
    if (!isOpen || !schoolId || !sessionId) {
      return undefined;
    }

    const controller = new AbortController();

    Promise.all([
      getAcademicTerms(Number(sessionId), { signal: controller.signal }),
      getAcademicClasses(
        {
          academicSessionId: Number(sessionId),
          schoolId: Number(schoolId),
        },
        { signal: controller.signal }
      ),
    ])
      .then(([termsData, classesData]) => {
        if (!controller.signal.aborted) {
          setTerms(Array.isArray(termsData) ? termsData : []);
          setClasses(Array.isArray(classesData) ? classesData : []);
          setMetaLoading(false);
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !controller.signal.aborted) {
          setLocalError(normalized.message);
          setMetaLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [isOpen, schoolId, sessionId]);

  if (!isOpen) {
    return null;
  }

  function handleSessionChange(nextSessionId) {
    setSessionId(nextSessionId);
    setTermId("");
    setClassId("");
    setLocalError("");
    if (!nextSessionId) {
      setTerms([]);
      setClasses([]);
      setMetaLoading(false);
    } else {
      setMetaLoading(true);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError("");

    if (!sessionId || !termId) {
      setLocalError(
        "Select both an academic session and an academic term for criteria-based reprinting."
      );
      return;
    }

    const selectedSession = sessions.find((s) => String(s.id) === sessionId);
    const selectedTerm = terms.find((t) => String(t.id) === termId);
    const selectedClass = classes.find((c) => String(c.id) === classId);

    const subtitleParts = [
      schoolName || `School #${schoolId}`,
      selectedSession?.name,
      selectedTerm?.name,
      selectedClass
        ? `${selectedClass.level || ""} ${selectedClass.arm || ""}`.trim()
        : "All Classes",
    ].filter(Boolean);

    try {
      const items = await onSubmitCriteria({
        schoolId,
        academicSessionId: Number(sessionId),
        academicTermId: Number(termId),
        schoolClassId: classId ? Number(classId) : undefined,
        page,
        perPage,
        subtitle: `${subtitleParts.join(" • ")} (Batch Page ${page})`,
      });
      if (Array.isArray(items) && items.length === 0) {
        setLocalError(
          "No ACTIVE scratch cards matched the selected session, term, class, and page."
        );
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setLocalError(normalized.message);
      }
    }
  }

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!reprintLoading && typeof onClose === "function") {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <P12B className={styles.eyebrow}>Authorized Batch Print</P12B>
            <H4B id={titleId} className={styles.title}>
              Criteria-Based Scratch Card Reprint
            </H4B>
            <P14 id={descriptionId} className={styles.subtitle}>
              Retrieve existing ACTIVE cards for{" "}
              <strong>{schoolName || `School #${schoolId}`}</strong> in deterministic order (up to{" "}
              {MAX_SCRATCH_CARD_REPRINT_BATCH} cards per batch). REVOKED cards are excluded automatically.
            </P14>
          </div>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          {(localError || reprintError) && (
            <FormError
              variant="error"
              title="Reprint unavailable"
              message={localError || reprintError}
            />
          )}

          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="reprint-session" className={styles.label}>
                <P12B className={styles.labelText}>Academic Session *</P12B>
              </label>
              <select
                id="reprint-session"
                value={sessionId}
                disabled={reprintLoading}
                onChange={(event) => handleSessionChange(event.target.value)}
                className={styles.select}
                required
              >
                <option value="">Select academic session</option>
                {sessions.map((session) => (
                  <option key={session.id} value={String(session.id)}>
                    {session.name}
                    {session.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="reprint-term" className={styles.label}>
                <P12B className={styles.labelText}>Academic Term *</P12B>
              </label>
              <select
                id="reprint-term"
                value={termId}
                disabled={reprintLoading || !sessionId || metaLoading}
                onChange={(event) => setTermId(event.target.value)}
                className={styles.select}
                required
              >
                <option value="">
                  {sessionId ? "Select academic term" : "Select session first"}
                </option>
                {terms.map((term) => (
                  <option key={term.id} value={String(term.id)}>
                    {term.name}
                    {term.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="reprint-class" className={styles.label}>
                <P12B className={styles.labelText}>School Class (Optional)</P12B>
              </label>
              <select
                id="reprint-class"
                value={classId}
                disabled={reprintLoading || !sessionId || metaLoading}
                onChange={(event) => setClassId(event.target.value)}
                className={styles.select}
              >
                <option value="">All classes in session</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={String(cls.id)}>
                    {`${cls.level || ""} ${cls.arm || ""}`.trim() || `Class #${cls.id}`}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.twoCol}>
              <div className={styles.field}>
                <label htmlFor="reprint-page" className={styles.label}>
                  <P12B className={styles.labelText}>Batch Page</P12B>
                </label>
                <input
                  id="reprint-page"
                  type="number"
                  min={1}
                  value={page}
                  disabled={reprintLoading}
                  onChange={(event) =>
                    setPage(Math.max(1, Number(event.target.value) || 1))
                  }
                  className={styles.select}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="reprint-per-page" className={styles.label}>
                  <P12B className={styles.labelText}>Cards Per Batch</P12B>
                </label>
                <select
                  id="reprint-per-page"
                  value={perPage}
                  disabled={reprintLoading}
                  onChange={(event) => setPerPage(Number(event.target.value))}
                  className={styles.select}
                >
                  <option value={20}>20 cards</option>
                  <option value={50}>50 cards</option>
                  <option value={100}>100 cards (max)</option>
                </select>
              </div>
            </div>
          </div>

          <P12 className={styles.hint}>
            Note: Reprinting retrieves ACTIVE cards with their stored class scope
            at generation time (`school_class_id`).
          </P12>

          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              disabled={reprintLoading}
              onClick={onClose}
              className={styles.actionBtn}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={reprintLoading}
              loadingText="Retrieving Active Cards..."
              className={styles.actionBtn}
            >
              Load Printable Cards
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CriteriaReprintModal;
