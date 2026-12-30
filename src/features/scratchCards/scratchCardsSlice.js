import { createSlice } from "@reduxjs/toolkit";
import { normalizeApiError } from "../../api/apiClient";
import {
  generateScratchCard,
  generateScratchCardsBulk,
  generateScratchCardsForRoster,
  generateScratchCardsForSchool,
  getScratchCardById,
  listScratchCards,
  replaceScratchCard,
  reprintScratchCards,
  revokeScratchCard,
} from "../../api/scratchCardsApi";
import {
  clearAuthState,
  markSchoolDeactivated,
  sessionInvalidated,
} from "../auth/authSlice";

const initialState = {
  schoolId: null,
  filters: {
    academicSessionId: "",
    academicTermId: "",
    schoolClassId: "",
    status: "",
    searchQuery: "",
    sortBy: "created_desc",
    page: 1,
    perPage: 50,
  },
  items: [],
  hasNextPage: false,
  loading: false,
  error: "",
  listRequestSeq: 0,

  selectedCardId: null,
  detail: null,
  detailLoading: false,
  detailError: "",
  detailRequestSeq: 0,

  generationLoading: false,
  generationError: "",
  generationResult: null,

  mutationLoadingId: null,
  mutationType: "",
  mutationError: "",

  reprintLoading: false,
  reprintError: "",
  printSheet: null, // { title, subtitle, items: [{ card, pin }] }
};

const scratchCardsSlice = createSlice({
  name: "scratchCards",
  initialState,
  reducers: {
    resetScratchCardsForSchool(state, action) {
      const nextSchoolId = action.payload ?? null;
      state.schoolId = nextSchoolId;
      state.filters = {
        academicSessionId: "",
        academicTermId: "",
        schoolClassId: "",
        status: "",
        searchQuery: "",
        sortBy: "created_desc",
        page: 1,
        perPage: state.filters.perPage || 50,
      };
      state.items = [];
      state.hasNextPage = false;
      state.loading = false;
      state.error = "";
      state.listRequestSeq += 1;

      state.selectedCardId = null;
      state.detail = null;
      state.detailLoading = false;
      state.detailError = "";
      state.detailRequestSeq += 1;

      state.generationError = "";
      state.generationResult = null;
      state.mutationError = "";
      state.reprintError = "";
      state.printSheet = null;
    },

    updateScratchCardFilters(state, action) {
      const patch = action.payload || {};
      state.filters = {
        ...state.filters,
        ...patch,
      };
    },

    resetScratchCardFilterControls(state) {
      state.filters = {
        ...state.filters,
        academicSessionId: "",
        academicTermId: "",
        schoolClassId: "",
        status: "",
        searchQuery: "",
        sortBy: "created_desc",
        page: 1,
      };
    },

    fetchScratchCardsStarted(state, action) {
      const { reqSeq, schoolId } = action.payload;
      if (state.schoolId === null && schoolId) {
        state.schoolId = schoolId;
      }
      state.listRequestSeq = reqSeq;
      state.loading = true;
      state.error = "";
    },

    fetchScratchCardsSucceeded(state, action) {
      const { reqSeq, schoolId, items, perPage } = action.payload;
      if (reqSeq !== state.listRequestSeq || schoolId !== state.schoolId) {
        return;
      }
      const safeItems = Array.isArray(items) ? items : [];
      state.loading = false;
      state.error = "";
      state.items = safeItems;
      state.hasNextPage = safeItems.length >= perPage;
    },

    fetchScratchCardsFailed(state, action) {
      const { reqSeq, schoolId, error } = action.payload;
      if (reqSeq !== state.listRequestSeq || schoolId !== state.schoolId) {
        return;
      }
      state.loading = false;
      state.error = error || "Unable to load scratch cards.";
    },

    openScratchCardDetail(state, action) {
      const cardId = action.payload ?? null;
      state.selectedCardId = cardId;
      state.detail = null;
      state.detailError = "";
      state.detailLoading = Boolean(cardId);
      state.detailRequestSeq += 1;
    },

    closeScratchCardDetail(state) {
      state.selectedCardId = null;
      state.detail = null;
      state.detailError = "";
      state.detailLoading = false;
      state.detailRequestSeq += 1;
    },

    fetchScratchCardDetailStarted(state, action) {
      const { reqSeq, cardId } = action.payload;
      if (state.selectedCardId !== cardId) {
        return;
      }
      state.detailRequestSeq = reqSeq;
      state.detailLoading = true;
      state.detailError = "";
    },

    fetchScratchCardDetailSucceeded(state, action) {
      const { reqSeq, card } = action.payload;
      if (reqSeq !== state.detailRequestSeq) {
        return;
      }
      state.detailLoading = false;
      state.detailError = "";
      state.detail = card || null;
      if (card?.id) {
        state.items = state.items.map((item) =>
          item.id === card.id ? card : item
        );
      }
    },

    fetchScratchCardDetailFailed(state, action) {
      const { reqSeq, error } = action.payload;
      if (reqSeq !== state.detailRequestSeq) {
        return;
      }
      state.detailLoading = false;
      state.detailError = error || "Unable to load scratch card details.";
    },

    generationStarted(state) {
      state.generationLoading = true;
      state.generationError = "";
    },

    generationSucceeded(state, action) {
      state.generationLoading = false;
      state.generationError = "";
      state.generationResult = action.payload || null;
    },

    generationFailed(state, action) {
      state.generationLoading = false;
      state.generationError =
        action.payload || "Scratch card generation failed.";
    },

    clearGenerationFeedback(state) {
      state.generationError = "";
      state.generationResult = null;
    },

    mutationStarted(state, action) {
      const { cardId, type } = action.payload;
      state.mutationLoadingId = cardId;
      state.mutationType = type;
      state.mutationError = "";
    },

    revokeSucceeded(state, action) {
      const updatedCard = action.payload;
      state.mutationLoadingId = null;
      state.mutationType = "";
      state.mutationError = "";
      if (updatedCard?.id) {
        state.items = state.items.map((item) =>
          item.id === updatedCard.id ? updatedCard : item
        );
        if (state.detail?.id === updatedCard.id) {
          state.detail = updatedCard;
        }
      }
    },

    replaceSucceeded(state) {
      state.mutationLoadingId = null;
      state.mutationType = "";
      state.mutationError = "";
    },

    mutationFailed(state, action) {
      state.mutationLoadingId = null;
      state.mutationType = "";
      state.mutationError =
        action.payload || "Unable to update scratch card status.";
    },

    clearMutationError(state) {
      state.mutationError = "";
    },

    reprintStarted(state) {
      state.reprintLoading = true;
      state.reprintError = "";
    },

    reprintSucceeded(state, action) {
      state.reprintLoading = false;
      state.reprintError = "";
      state.printSheet = action.payload || null;
    },

    reprintFailed(state, action) {
      state.reprintLoading = false;
      state.reprintError =
        action.payload || "Unable to retrieve printable scratch cards.";
    },

    openPrintSheetDirectly(state, action) {
      state.reprintLoading = false;
      state.reprintError = "";
      state.printSheet = action.payload || null;
    },

    closePrintSheet(state) {
      state.reprintError = "";
      state.printSheet = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(clearAuthState, () => initialState)
      .addCase(sessionInvalidated, () => initialState)
      .addCase(markSchoolDeactivated, () => initialState);
  },
});

export const {
  resetScratchCardsForSchool,
  updateScratchCardFilters,
  resetScratchCardFilterControls,
  fetchScratchCardsStarted,
  fetchScratchCardsSucceeded,
  fetchScratchCardsFailed,
  openScratchCardDetail,
  closeScratchCardDetail,
  fetchScratchCardDetailStarted,
  fetchScratchCardDetailSucceeded,
  fetchScratchCardDetailFailed,
  generationStarted,
  generationSucceeded,
  generationFailed,
  clearGenerationFeedback,
  mutationStarted,
  revokeSucceeded,
  replaceSucceeded,
  mutationFailed,
  clearMutationError,
  reprintStarted,
  reprintSucceeded,
  reprintFailed,
  openPrintSheetDirectly,
  closePrintSheet,
} = scratchCardsSlice.actions;

// =============================================================================
// Async Thunks with Stale-Response Protection
// =============================================================================

let nextListSeq = 1;
let nextDetailSeq = 1;

export function fetchScratchCards({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  status,
  page,
  perPage,
  signal,
} = {}) {
  return async (dispatch, getState) => {
    const state = getState().scratchCards;
    const targetSchoolId = schoolId ?? state.schoolId;
    if (!targetSchoolId) {
      return [];
    }

    const effectiveSessionId =
      academicSessionId !== undefined
        ? academicSessionId
        : state.filters.academicSessionId;
    const effectiveTermId =
      academicTermId !== undefined
        ? academicTermId
        : state.filters.academicTermId;
    const effectiveClassId =
      schoolClassId !== undefined
        ? schoolClassId
        : state.filters.schoolClassId;
    const effectiveStatus =
      status !== undefined ? status : state.filters.status;
    const effectivePage = page ?? state.filters.page ?? 1;
    const effectivePerPage = perPage ?? state.filters.perPage ?? 50;

    const reqSeq = nextListSeq++;
    dispatch(fetchScratchCardsStarted({ reqSeq, schoolId: targetSchoolId }));

    try {
      const items = await listScratchCards({
        schoolId: targetSchoolId,
        academicSessionId: effectiveSessionId || undefined,
        academicTermId: effectiveTermId || undefined,
        schoolClassId: effectiveClassId || undefined,
        status: effectiveStatus || undefined,
        page: effectivePage,
        perPage: effectivePerPage,
        signal,
      });

      dispatch(
        fetchScratchCardsSucceeded({
          reqSeq,
          schoolId: targetSchoolId,
          items,
          perPage: effectivePerPage,
        })
      );
      return items;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(
          fetchScratchCardsFailed({
            reqSeq,
            schoolId: targetSchoolId,
            error: normalized.message,
          })
        );
      }
      throw normalized;
    }
  };
}

export function fetchScratchCardDetail(cardId, { signal } = {}) {
  return async (dispatch) => {
    const reqSeq = nextDetailSeq++;
    dispatch(openScratchCardDetail(cardId));
    dispatch(fetchScratchCardDetailStarted({ reqSeq, cardId }));

    try {
      const card = await getScratchCardById(cardId, { signal });
      dispatch(fetchScratchCardDetailSucceeded({ reqSeq, card }));
      return card;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(
          fetchScratchCardDetailFailed({
            reqSeq,
            error: normalized.message,
          })
        );
      }
      throw normalized;
    }
  };
}

export function generateSingleScratchCardThunk(params, { signal } = {}) {
  return async (dispatch) => {
    dispatch(generationStarted());
    try {
      const data = await generateScratchCard(params, { signal });
      const result = {
        mode: "single",
        generatedCount: 1,
        skippedExistingCount: 0,
        skippedExisting: [],
        skippedIneligibleCount: 0,
        skippedIneligible: [],
        items: data?.card ? [{ card: data.card, pin: data.pin }] : [],
      };
      dispatch(generationSucceeded(result));
      dispatch(fetchScratchCards({ schoolId: params.schoolId }));
      return result;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(generationFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

export function generateBulkScratchCardsThunk(params, { signal } = {}) {
  return async (dispatch) => {
    dispatch(generationStarted());
    try {
      const data = await generateScratchCardsBulk(params, { signal });
      const items = Array.isArray(data?.items) ? data.items : [];
      const result = {
        mode: "bulk",
        generatedCount: data?.count ?? items.length,
        skippedExistingCount: 0,
        skippedExisting: [],
        skippedIneligibleCount: 0,
        skippedIneligible: [],
        items,
      };
      dispatch(generationSucceeded(result));
      dispatch(fetchScratchCards({ schoolId: params.schoolId }));
      return result;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(generationFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

export function generateRosterScratchCardsThunk(params, { signal } = {}) {
  return async (dispatch) => {
    dispatch(generationStarted());
    try {
      const data = await generateScratchCardsForRoster(params, { signal });
      const items = Array.isArray(data?.items) ? data.items : [];
      const result = {
        mode: "roster",
        generatedCount: data?.count ?? items.length,
        skippedExistingCount: 0,
        skippedExisting: [],
        skippedIneligibleCount: 0,
        skippedIneligible: [],
        items,
      };
      dispatch(generationSucceeded(result));
      dispatch(fetchScratchCards({ schoolId: params.schoolId }));
      return result;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(generationFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

export function generateSchoolScratchCardsThunk(params, { signal } = {}) {
  return async (dispatch) => {
    dispatch(generationStarted());
    try {
      const data = await generateScratchCardsForSchool(params, { signal });
      const items = Array.isArray(data?.items) ? data.items : [];
      const result = {
        mode: "school",
        generatedCount: data?.generated_count ?? items.length,
        skippedExistingCount: data?.skipped_existing_count ?? 0,
        skippedExisting: Array.isArray(data?.skipped_existing)
          ? data.skipped_existing
          : [],
        skippedIneligibleCount: data?.skipped_ineligible_count ?? 0,
        skippedIneligible: Array.isArray(data?.skipped_ineligible)
          ? data.skipped_ineligible
          : [],
        items,
      };
      dispatch(generationSucceeded(result));
      dispatch(fetchScratchCards({ schoolId: params.schoolId }));
      return result;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(generationFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

export function revokeScratchCardThunk(cardId, { signal } = {}) {
  return async (dispatch, getState) => {
    dispatch(mutationStarted({ cardId, type: "revoke" }));
    try {
      const updatedCard = await revokeScratchCard(cardId, { signal });
      dispatch(revokeSucceeded(updatedCard));
      const schoolId = getState().scratchCards?.schoolId;
      if (schoolId) {
        dispatch(fetchScratchCards({ schoolId }));
      }
      return updatedCard;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(mutationFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

export function replaceScratchCardThunk(cardId, { signal } = {}) {
  return async (dispatch, getState) => {
    dispatch(mutationStarted({ cardId, type: "replace" }));
    try {
      const data = await replaceScratchCard(cardId, { signal });
      dispatch(replaceSucceeded());
      const schoolId = getState().scratchCards?.schoolId;
      if (schoolId) {
        dispatch(fetchScratchCards({ schoolId }));
      }
      if (getState().scratchCards?.selectedCardId === cardId) {
        dispatch(closeScratchCardDetail());
      }
      return data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(mutationFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

export function reprintScratchCardsThunk(
  params,
  { title = "Authorized Scratch Card Print Sheet", subtitle = "", signal } = {}
) {
  return async (dispatch) => {
    dispatch(reprintStarted());
    try {
      const data = await reprintScratchCards(params, { signal });
      const items = Array.isArray(data?.items) ? data.items : [];
      dispatch(
        reprintSucceeded({
          title,
          subtitle,
          items,
        })
      );
      return items;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(reprintFailed(normalized.message));
      }
      throw normalized;
    }
  };
}

// =============================================================================
// Selectors
// =============================================================================

export const selectScratchCardsState = (state) => state.scratchCards;
export const selectScratchCardFilters = (state) =>
  state.scratchCards?.filters || initialState.filters;

export default scratchCardsSlice.reducer;
