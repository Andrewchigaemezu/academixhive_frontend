import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getAcademicClasses, getAcademicSessions, getAcademicTerms } from "../../api/academicSetupApi";
import { normalizeApiError } from "../../api/apiClient";
import {
  filterAndSortScratchCards,
  formatScratchCardSerial,
  MAX_SCRATCH_CARD_REPRINT_BATCH,
} from "../../api/scratchCardsApi";
import { getSchools } from "../../api/schoolsApi";
import { setActiveSchool } from "../../features/auth/authSlice";
import {
  clearGenerationFeedback,
  clearMutationError,
  closePrintSheet,
  closeScratchCardDetail,
  fetchScratchCardDetail,
  fetchScratchCards,
  generateBulkScratchCardsThunk,
  generateRosterScratchCardsThunk,
  generateSchoolScratchCardsThunk,
  generateSingleScratchCardThunk,
  openPrintSheetDirectly,
  replaceScratchCardThunk,
  reprintScratchCardsThunk,
  resetScratchCardFilterControls,
  resetScratchCardsForSchool,
  revokeScratchCardThunk,
  selectScratchCardsState,
  updateScratchCardFilters,
} from "../../features/scratchCards/scratchCardsSlice";
import { H2B } from "../../utilities/H2";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import CriteriaReprintModal from "./CriteriaReprintModal";
import GenerateScratchCardsModal from "./GenerateScratchCardsModal";
import ScratchCardDetailsModal from "./ScratchCardDetailsModal";
import ScratchCardPrintModal from "./ScratchCardPrintModal";
import ScratchCardsFiltersBar from "./ScratchCardsFiltersBar";
import ScratchCardsPagination from "./ScratchCardsPagination";
import ScratchCardsSummaryGrid from "./ScratchCardsSummaryGrid";
import ScratchCardsTable from "./ScratchCardsTable";
import styles from "./ScratchCardsWorkspace.module.css";

function ScratchCardsWorkspace({ authContext, loaderAuthError = "" }) {
  const dispatch = useDispatch();
  const scState = useSelector(selectScratchCardsState);

  const {
    canManageScratchCards,
    isPlatformSuperAdmin,
    targetSchool,
    targetSchoolId,
  } = authContext;

  const [schoolChoices, setSchoolChoices] = useState([]);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsLoaded, setSchoolsLoaded] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");

  const [sessions, setSessions] = useState([]);
  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState("");

  const [selectedCardIds, setSelectedCardIds] = useState([]);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [isCriteriaReprintOpen, setIsCriteriaReprintOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null); // { mode: "revoke" | "replace", card }
  const [feedback, setFeedback] = useState(null);

  const listAbortRef = useRef(null);
  const selectedSessionId = scState.filters.academicSessionId;

  useEffect(() => {
    return () => {
      if (listAbortRef.current) {
        listAbortRef.current.abort();
      }
    };
  }, []);

  // Reset Redux scratch-card state whenever active target school changes.
  useEffect(() => {
    if (!canManageScratchCards) {
      return;
    }
    if (scState.schoolId !== targetSchoolId) {
      if (listAbortRef.current) {
        listAbortRef.current.abort();
      }
      dispatch(resetScratchCardsForSchool(targetSchoolId));
    }
  }, [canManageScratchCards, scState.schoolId, targetSchoolId, dispatch]);

  // Load academic sessions for selected school.
  useEffect(() => {
    if (!canManageScratchCards || !targetSchoolId) {
      return undefined;
    }

    const controller = new AbortController();

    getAcademicSessions({
      schoolId: targetSchoolId,
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setSessions(Array.isArray(data) ? data : []);
          setMetaError("");
          setMetaLoading(false);
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !controller.signal.aborted) {
          setMetaError(normalized.message);
          setMetaLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [canManageScratchCards, targetSchoolId]);

  // Load terms & classes when session filter changes.
  useEffect(() => {
    if (!canManageScratchCards || !targetSchoolId || !selectedSessionId) {
      return undefined;
    }

    const controller = new AbortController();

    Promise.all([
      getAcademicTerms(Number(selectedSessionId), { signal: controller.signal }),
      getAcademicClasses(
        {
          academicSessionId: Number(selectedSessionId),
          schoolId: Number(targetSchoolId),
        },
        { signal: controller.signal }
      ),
    ])
      .then(([termsData, classesData]) => {
        if (!controller.signal.aborted) {
          setTerms(Array.isArray(termsData) ? termsData : []);
          setClasses(Array.isArray(classesData) ? classesData : []);
          setMetaError("");
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !controller.signal.aborted) {
          setMetaError(normalized.message);
        }
      });

    return () => {
      controller.abort();
    };
  }, [canManageScratchCards, targetSchoolId, selectedSessionId]);

  // Fetch scratch cards whenever schoolId or backend list query params change.
  const {
    academicSessionId,
    academicTermId,
    schoolClassId,
    status,
    page,
    perPage,
    searchQuery,
    sortBy,
  } = scState.filters;

  useEffect(() => {
    if (
      !canManageScratchCards ||
      !targetSchoolId ||
      scState.schoolId !== targetSchoolId
    ) {
      return undefined;
    }

    if (listAbortRef.current) {
      listAbortRef.current.abort();
    }
    const controller = new AbortController();
    listAbortRef.current = controller;

    dispatch(
      fetchScratchCards({
        schoolId: targetSchoolId,
        academicSessionId,
        academicTermId,
        schoolClassId,
        status,
        page,
        perPage,
        signal: controller.signal,
      })
    ).catch(() => {
      // Error state is managed inside Redux slice.
    });

    return () => {
      controller.abort();
    };
  }, [
    canManageScratchCards,
    targetSchoolId,
    scState.schoolId,
    academicSessionId,
    academicTermId,
    schoolClassId,
    status,
    page,
    perPage,
    dispatch,
  ]);

  const displayedCards = useMemo(
    () =>
      filterAndSortScratchCards(scState.items, {
        searchQuery,
        sortBy,
      }),
    [scState.items, searchQuery, sortBy]
  );

  const visibleActiveSelection = useMemo(() => {
    const activeIdsOnPage = new Set(
      scState.items
        .filter((card) => card?.status === "ACTIVE")
        .map((card) => card.id)
    );
    return selectedCardIds.filter((id) => activeIdsOnPage.has(id));
  }, [scState.items, selectedCardIds]);

  async function handleLoadWorkspaceSchools() {
    if (loadingSchools) {
      return;
    }
    setLoadingSchools(true);
    setSchoolsError("");

    try {
      const list = await getSchools();
      setSchoolChoices(Array.isArray(list) ? list : []);
      setSchoolsLoaded(true);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSchoolsError(
        normalized.message || "Unable to load owned schools for selection."
      );
    } finally {
      setLoadingSchools(false);
    }
  }

  function handleFilterChange(patch) {
    setFeedback(null);
    if ("academicSessionId" in patch && !patch.academicSessionId) {
      setTerms([]);
      setClasses([]);
    }
    dispatch(updateScratchCardFilters(patch));
  }

  function handleClearFilters() {
    setFeedback(null);
    setTerms([]);
    setClasses([]);
    setSelectedCardIds([]);
    dispatch(resetScratchCardFilterControls());
  }

  function handleRefreshList() {
    if (!targetSchoolId) {
      return;
    }
    if (listAbortRef.current) {
      listAbortRef.current.abort();
    }
    const controller = new AbortController();
    listAbortRef.current = controller;

    dispatch(
      fetchScratchCards({
        schoolId: targetSchoolId,
        signal: controller.signal,
      })
    ).catch(() => {});
  }

  function handleToggleSelectCard(cardId) {
    setSelectedCardIds((prev) => {
      if (prev.includes(cardId)) {
        return prev.filter((id) => id !== cardId);
      }
      if (prev.length >= MAX_SCRATCH_CARD_REPRINT_BATCH) {
        setFeedback({
          variant: "warning",
          title: "Selection limit reached",
          message: `You can reprint at most ${MAX_SCRATCH_CARD_REPRINT_BATCH} active cards per batch.`,
        });
        return prev;
      }
      return [...prev, cardId];
    });
  }

  function handleToggleSelectAllActive(activeIds, shouldSelect) {
    if (!shouldSelect) {
      setSelectedCardIds([]);
      return;
    }
    setSelectedCardIds(activeIds.slice(0, MAX_SCRATCH_CARD_REPRINT_BATCH));
  }

  async function handlePrintSingleCard(card) {
    if (!card?.id || !targetSchoolId) {
      return;
    }
    setFeedback(null);
    try {
      await dispatch(
        reprintScratchCardsThunk(
          {
            schoolId: targetSchoolId,
            cardIds: [card.id],
          },
          {
            title: `Scratch Card Print Sheet • ${formatScratchCardSerial(card.id)}`,
            subtitle: `${card.student_name || `Student #${card.student_id}`} (${card.registration_number || "No reg number"})`,
          }
        )
      );
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        variant: "error",
        title: "Print failed",
        message: normalized.message,
      });
    }
  }

  async function handleReprintSelected() {
    if (visibleActiveSelection.length === 0 || !targetSchoolId) {
      return;
    }
    setFeedback(null);
    try {
      await dispatch(
        reprintScratchCardsThunk(
          {
            schoolId: targetSchoolId,
            cardIds: visibleActiveSelection,
          },
          {
            title: "Selected Scratch Cards Reprint Sheet",
            subtitle: `${targetSchool?.name || `School #${targetSchoolId}`} • ${visibleActiveSelection.length} selected card${visibleActiveSelection.length === 1 ? "" : "s"}`,
          }
        )
      );
      setSelectedCardIds([]);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        variant: "error",
        title: "Batch reprint failed",
        message: normalized.message,
      });
    }
  }

  async function handleCriteriaReprintSubmit({
    schoolId,
    academicSessionId: reqSessionId,
    academicTermId: reqTermId,
    schoolClassId: reqClassId,
    page: reqPage,
    perPage: reqPerPage,
    subtitle,
  }) {
    const items = await dispatch(
      reprintScratchCardsThunk(
        {
          schoolId,
          academicSessionId: reqSessionId,
          academicTermId: reqTermId,
          schoolClassId: reqClassId,
          page: reqPage,
          perPage: reqPerPage,
        },
        {
          title: "Criteria-Based Scratch Card Reprint",
          subtitle,
        }
      )
    );
    if (Array.isArray(items) && items.length > 0) {
      setIsCriteriaReprintOpen(false);
    }
    return items;
  }

  async function handleConfirmLifecycleAction() {
    if (!confirmTarget?.card?.id) {
      return;
    }

    const { mode, card } = confirmTarget;
    dispatch(clearMutationError());
    setFeedback(null);

    try {
      if (mode === "revoke") {
        await dispatch(revokeScratchCardThunk(card.id));
        setConfirmTarget(null);
        setSelectedCardIds((prev) => prev.filter((id) => id !== card.id));
        setFeedback({
          variant: "success",
          title: `${formatScratchCardSerial(card.id)} revoked`,
          message:
            "This scratch card is now REVOKED and can no longer be used for public result access or coverage checks.",
        });
      } else if (mode === "replace") {
        const result = await dispatch(replaceScratchCardThunk(card.id));
        setConfirmTarget(null);
        setSelectedCardIds((prev) => prev.filter((id) => id !== card.id));
        const newCard = result?.card;
        if (newCard) {
          dispatch(
            openPrintSheetDirectly({
              title: `Replacement Scratch Card • ${formatScratchCardSerial(newCard.id)}`,
              subtitle: `Replaced ${formatScratchCardSerial(card.id)} for ${newCard.student_name || `Student #${newCard.student_id}`}`,
              items: [{ card: newCard, pin: result?.pin || "" }],
            })
          );
        }
        setFeedback({
          variant: "success",
          title: `Replacement issued (${formatScratchCardSerial(newCard?.id)})`,
          message:
            "The previous card was superseded/revoked and a fresh ACTIVE card with a new PIN is ready to print.",
        });
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      setConfirmTarget(null);
      setFeedback({
        variant: "error",
        title: mode === "revoke" ? "Revocation failed" : "Replacement failed",
        message: normalized.message,
      });
    }
  }

  const hasFilters = Boolean(
    academicSessionId || academicTermId || schoolClassId || status || searchQuery.trim()
  );

  return (
    <div className={styles.page}>
      <header className={styles.headerCard}>
        <div className={styles.headerCopy}>
          <div className={styles.badgeRow}>
            <span className={styles.rolePill}>
              <P12B className={styles.rolePillText}>SUPER_ADMIN Only</P12B>
            </span>
            <span className={styles.scopePill}>
              <P12 className={styles.scopePillText}>print_scratch_cards</P12>
            </span>
            {targetSchool?.name && (
              <span className={styles.schoolPill}>
                <P12B className={styles.schoolPillText}>{targetSchool.name}</P12B>
              </span>
            )}
          </div>
          <H2B className={styles.heading}>Scratch Cards</H2B>
          <P14 className={styles.subtitle}>
            Generate, inspect, print, reprint, replace, and revoke reusable
            term-locked student Scratch Cards across your owned schools.
          </P14>
        </div>

        {canManageScratchCards && targetSchoolId && (
          <div className={styles.headerActions}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFeedback(null);
                setIsCriteriaReprintOpen(true);
              }}
              className={styles.headerBtn}
            >
              Criteria Reprint
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setFeedback(null);
                dispatch(clearGenerationFeedback());
                setIsGenerateOpen(true);
              }}
              className={styles.headerBtn}
            >
              Generate Scratch Cards
            </Button>
          </div>
        )}
      </header>

      {loaderAuthError && (
        <FormError
          variant="error"
          title="Unable to verify Scratch Card access"
          message={loaderAuthError}
        />
      )}

      {!canManageScratchCards ? (
        <FormError
          variant="error"
          title="Owning platform SUPER_ADMIN access required"
          message={
            isPlatformSuperAdmin
              ? "Your SUPER_ADMIN account is missing the required 'print_scratch_cards' permission."
              : "Scratch Card administration is restricted exclusively to the owning platform-level SUPER_ADMIN (PRINCIPAL, ICT_ADMIN, and TEACHER roles cannot administer Scratch Cards)."
          }
        />
      ) : !targetSchoolId ? (
        <section
          className={styles.workspaceCard}
          aria-labelledby="select-scratch-school-heading"
        >
          <H4B
            id="select-scratch-school-heading"
            className={styles.workspaceTitle}
          >
            Select a School Workspace
          </H4B>
          <P14 className={styles.workspaceBody}>
            Choose one of your owned schools below or use the top bar school
            switcher to view, generate, reprint, or revoke Scratch Cards.
          </P14>

          {schoolsError && <FormError message={schoolsError} />}

          <div>
            <Button
              type="button"
              variant="primary"
              isLoading={loadingSchools}
              loadingText="Loading schools..."
              onClick={handleLoadWorkspaceSchools}
              className={styles.headerBtn}
            >
              {schoolsLoaded ? "Refresh School List" : "Choose School Workspace"}
            </Button>
          </div>

          {schoolsLoaded && (
            <div className={styles.schoolGrid}>
              {schoolChoices.length === 0 ? (
                <P14 className={styles.emptySchoolText}>
                  No owned schools were found for this SUPER_ADMIN account.
                </P14>
              ) : (
                schoolChoices.map((school) => (
                  <button
                    key={school.id}
                    type="button"
                    onClick={() => dispatch(setActiveSchool(school))}
                    className={styles.schoolChoiceBtn}
                  >
                    <P14B className={styles.choiceName}>{school.name}</P14B>
                    <P12 className={styles.choiceMeta}>
                      {school.email || "No email"} •{" "}
                      {school.is_active === false ? "Inactive" : "Active"}
                    </P12>
                  </button>
                ))
              )}
            </div>
          )}
        </section>
      ) : (
        <>
          <ScratchCardsSummaryGrid
            items={scState.items}
            page={page}
            perPage={perPage}
            isLoading={scState.loading}
          />

          {feedback?.message && (
            <FormError
              variant={feedback.variant || "success"}
              title={feedback.title}
              message={feedback.message}
            />
          )}

          {metaError && (
            <FormError
              variant="warning"
              title="Academic filter metadata warning"
              message={metaError}
            />
          )}

          {scState.error ? (
            <div className={styles.errorBox}>
              <FormError
                variant="error"
                title="Unable to load scratch cards"
                message={scState.error}
              />
              <Button
                type="button"
                variant="secondary"
                isLoading={scState.loading}
                loadingText="Retrying..."
                onClick={handleRefreshList}
                className={styles.headerBtn}
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              <ScratchCardsFiltersBar
                filters={scState.filters}
                sessions={sessions}
                terms={terms}
                classes={classes}
                loadingMeta={metaLoading}
                isRefreshing={scState.loading}
                onFilterChange={handleFilterChange}
                onClearFilters={handleClearFilters}
                onRefresh={handleRefreshList}
              />

              <ScratchCardsTable
                cards={displayedCards}
                totalLoadedOnPage={scState.items.length}
                hasFilters={hasFilters}
                selectedCardIds={visibleActiveSelection}
                isLoading={scState.loading}
                isMutatingId={scState.mutationLoadingId}
                reprintLoading={scState.reprintLoading}
                onToggleSelectCard={handleToggleSelectCard}
                onToggleSelectAllActive={handleToggleSelectAllActive}
                onClearSelection={() => setSelectedCardIds([])}
                onReprintSelected={handleReprintSelected}
                onClearFilters={handleClearFilters}
                onOpenGenerate={() => {
                  setFeedback(null);
                  dispatch(clearGenerationFeedback());
                  setIsGenerateOpen(true);
                }}
                onViewDetails={(cardId) => dispatch(fetchScratchCardDetail(cardId))}
                onPrintSingle={handlePrintSingleCard}
                onRequestReplace={(card) =>
                  setConfirmTarget({ mode: "replace", card })
                }
                onRequestRevoke={(card) =>
                  setConfirmTarget({ mode: "revoke", card })
                }
              />

              <ScratchCardsPagination
                page={page}
                perPage={perPage}
                loadedCount={scState.items.length}
                hasNextPage={scState.hasNextPage}
                isLoading={scState.loading}
                onPageChange={(nextPage) => handleFilterChange({ page: nextPage })}
                onPerPageChange={(nextPerPage) =>
                  handleFilterChange({ perPage: nextPerPage, page: 1 })
                }
              />
            </>
          )}
        </>
      )}

      <ScratchCardDetailsModal
        isOpen={Boolean(scState.selectedCardId)}
        card={scState.detail}
        isLoading={scState.detailLoading}
        errorMessage={scState.detailError}
        isMutating={scState.mutationLoadingId === scState.selectedCardId}
        reprintLoading={scState.reprintLoading}
        onClose={() => dispatch(closeScratchCardDetail())}
        onRetry={() => {
          if (scState.selectedCardId) {
            dispatch(fetchScratchCardDetail(scState.selectedCardId));
          }
        }}
        onPrint={handlePrintSingleCard}
        onRequestReplace={(card) =>
          setConfirmTarget({ mode: "replace", card })
        }
        onRequestRevoke={(card) =>
          setConfirmTarget({ mode: "revoke", card })
        }
      />

      <GenerateScratchCardsModal
        isOpen={isGenerateOpen}
        schoolId={targetSchoolId}
        schoolName={targetSchool?.name || ""}
        sessions={sessions}
        isSubmitting={scState.generationLoading}
        generationError={scState.generationError}
        generationResult={scState.generationResult}
        onClose={() => setIsGenerateOpen(false)}
        onClearFeedback={() => dispatch(clearGenerationFeedback())}
        onGenerateSchool={(params) =>
          dispatch(generateSchoolScratchCardsThunk(params))
        }
        onGenerateRoster={(params) =>
          dispatch(generateRosterScratchCardsThunk(params))
        }
        onGenerateBulk={(params) =>
          dispatch(generateBulkScratchCardsThunk(params))
        }
        onGenerateSingle={(params) =>
          dispatch(generateSingleScratchCardThunk(params))
        }
        onPrintGeneratedItems={(items, meta) => {
          setIsGenerateOpen(false);
          dispatch(
            openPrintSheetDirectly({
              title: meta?.title || "Newly Generated Scratch Cards",
              subtitle: meta?.subtitle || "",
              items,
            })
          );
        }}
      />

      <CriteriaReprintModal
        isOpen={isCriteriaReprintOpen}
        schoolId={targetSchoolId}
        schoolName={targetSchool?.name || ""}
        sessions={sessions}
        reprintLoading={scState.reprintLoading}
        reprintError={scState.reprintError}
        onClose={() => setIsCriteriaReprintOpen(false)}
        onSubmitCriteria={handleCriteriaReprintSubmit}
      />

      <ScratchCardPrintModal
        printSheet={scState.printSheet}
        onClose={() => dispatch(closePrintSheet())}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={
          confirmTarget?.mode === "revoke"
            ? `Revoke ${formatScratchCardSerial(confirmTarget?.card?.id)}?`
            : `Replace ${formatScratchCardSerial(confirmTarget?.card?.id)}?`
        }
        message={
          confirmTarget?.mode === "revoke"
            ? `Revoking this scratch card for ${
                confirmTarget?.card?.student_name || "this student"
              } permanently disables result checking and result-coverage eligibility for the card while preserving historical usage counts. Note: backend revocation takes effect immediately with no separate reason field.`
            : `Replacing this scratch card for ${
                confirmTarget?.card?.student_name || "this student"
              } will revoke the current ACTIVE card (if active) and issue a new ACTIVE card with a fresh 12-digit PIN ready for printing.`
        }
        confirmLabel={
          confirmTarget?.mode === "revoke"
            ? "Revoke Scratch Card"
            : "Issue Replacement"
        }
        confirmVariant={confirmTarget?.mode === "revoke" ? "danger" : "primary"}
        isSubmitting={Boolean(scState.mutationLoadingId)}
        loadingText={
          confirmTarget?.mode === "revoke" ? "Revoking..." : "Replacing..."
        }
        onConfirm={handleConfirmLifecycleAction}
        onCancel={() => {
          if (!scState.mutationLoadingId) {
            setConfirmTarget(null);
          }
        }}
      />
    </div>
  );
}

export default ScratchCardsWorkspace;
