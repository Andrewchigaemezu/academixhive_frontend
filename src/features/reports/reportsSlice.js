import { createSlice } from "@reduxjs/toolkit";
import { normalizeApiError } from "../../api/apiClient";
import {
  BROADSHEET_DETAIL_LEVELS,
  getBroadsheetReport,
  getMasterSheetReport,
} from "../../api/reportsApi";
import {
  clearAuthState,
  markSchoolDeactivated,
  sessionInvalidated,
} from "../auth/authSlice";

function createInitialReportChannelState(extraFields = {}) {
  return {
    schoolId: null,
    academicSessionId: "",
    academicTermId: "",
    schoolClassId: "",
    data: null,
    loading: false,
    error: "",
    errorInfo: null,
    requestSeq: "init",
    ...extraFields,
  };
}

let nextContextSeq = 1;
const initialState = {
  broadsheet: createInitialReportChannelState({
    detailLevel: BROADSHEET_DETAIL_LEVELS.SUMMARY,
  }),
  masterSheet: createInitialReportChannelState(),
};

const reportsSlice = createSlice({
  name: "reports",
  initialState,
  reducers: {
    resetBroadsheetForSchool(state, action) {
      const nextSchoolId = action.payload ?? null;
      state.broadsheet = createInitialReportChannelState({
        schoolId: nextSchoolId,
        detailLevel:
          state.broadsheet?.detailLevel || BROADSHEET_DETAIL_LEVELS.SUMMARY,
        requestSeq: `ctx-${nextContextSeq++}`,
      });
    },

    updateBroadsheetContext(state, action) {
      const patch = action.payload || {};
      const next = {
        ...state.broadsheet,
        ...patch,
      };
      // Any change to school, session, term, class, or detail_level invalidates
      // previously loaded protected report data immediately to prevent stale display.
      const contextChanged =
        patch.schoolId !== undefined ||
        patch.academicSessionId !== undefined ||
        patch.academicTermId !== undefined ||
        patch.schoolClassId !== undefined ||
        patch.detailLevel !== undefined;

      if (contextChanged) {
        next.data = null;
        next.error = "";
        next.errorInfo = null;
        next.loading = false;
        next.requestSeq = `ctx-${nextContextSeq++}`;
      }

      state.broadsheet = next;
    },

    fetchBroadsheetStarted(state, action) {
      const { reqSeq, schoolId } = action.payload;
      if (state.broadsheet.schoolId === null && schoolId) {
        state.broadsheet.schoolId = schoolId;
      }
      state.broadsheet.requestSeq = reqSeq;
      state.broadsheet.loading = true;
      state.broadsheet.error = "";
      state.broadsheet.errorInfo = null;
      state.broadsheet.data = null;
    },

    fetchBroadsheetSucceeded(state, action) {
      const { reqSeq, schoolId, data } = action.payload;
      if (
        reqSeq !== state.broadsheet.requestSeq ||
        schoolId !== state.broadsheet.schoolId
      ) {
        return;
      }
      state.broadsheet.loading = false;
      state.broadsheet.error = "";
      state.broadsheet.errorInfo = null;
      state.broadsheet.data = data || null;
    },

    fetchBroadsheetFailed(state, action) {
      const { reqSeq, schoolId, error, errorInfo } = action.payload;
      if (
        reqSeq !== state.broadsheet.requestSeq ||
        schoolId !== state.broadsheet.schoolId
      ) {
        return;
      }
      // Always clear protected result payload after denial/error.
      state.broadsheet.loading = false;
      state.broadsheet.data = null;
      state.broadsheet.error = error || "Unable to load Broadsheet report.";
      state.broadsheet.errorInfo = errorInfo || null;
    },

    resetMasterSheetForSchool(state, action) {
      const nextSchoolId = action.payload ?? null;
      state.masterSheet = createInitialReportChannelState({
        schoolId: nextSchoolId,
        requestSeq: `ctx-${nextContextSeq++}`,
      });
    },

    updateMasterSheetContext(state, action) {
      const patch = action.payload || {};
      const next = {
        ...state.masterSheet,
        ...patch,
      };
      const contextChanged =
        patch.schoolId !== undefined ||
        patch.academicSessionId !== undefined ||
        patch.academicTermId !== undefined ||
        patch.schoolClassId !== undefined;

      if (contextChanged) {
        next.data = null;
        next.error = "";
        next.errorInfo = null;
        next.loading = false;
        next.requestSeq = `ctx-${nextContextSeq++}`;
      }

      state.masterSheet = next;
    },

    fetchMasterSheetStarted(state, action) {
      const { reqSeq, schoolId } = action.payload;
      if (state.masterSheet.schoolId === null && schoolId) {
        state.masterSheet.schoolId = schoolId;
      }
      state.masterSheet.requestSeq = reqSeq;
      state.masterSheet.loading = true;
      state.masterSheet.error = "";
      state.masterSheet.errorInfo = null;
      state.masterSheet.data = null;
    },

    fetchMasterSheetSucceeded(state, action) {
      const { reqSeq, schoolId, data } = action.payload;
      if (
        reqSeq !== state.masterSheet.requestSeq ||
        schoolId !== state.masterSheet.schoolId
      ) {
        return;
      }
      state.masterSheet.loading = false;
      state.masterSheet.error = "";
      state.masterSheet.errorInfo = null;
      state.masterSheet.data = data || null;
    },

    fetchMasterSheetFailed(state, action) {
      const { reqSeq, schoolId, error, errorInfo } = action.payload;
      if (
        reqSeq !== state.masterSheet.requestSeq ||
        schoolId !== state.masterSheet.schoolId
      ) {
        return;
      }
      // Always clear protected result payload after denial/error.
      state.masterSheet.loading = false;
      state.masterSheet.data = null;
      state.masterSheet.error = error || "Unable to load Master Sheet report.";
      state.masterSheet.errorInfo = errorInfo || null;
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
  resetBroadsheetForSchool,
  updateBroadsheetContext,
  fetchBroadsheetStarted,
  fetchBroadsheetSucceeded,
  fetchBroadsheetFailed,
  resetMasterSheetForSchool,
  updateMasterSheetContext,
  fetchMasterSheetStarted,
  fetchMasterSheetSucceeded,
  fetchMasterSheetFailed,
} = reportsSlice.actions;

// =============================================================================
// Async Thunks with Stale-Response Protection
// =============================================================================

let nextBroadsheetSeq = 1;
let nextMasterSheetSeq = 1;

export function fetchBroadsheetReport({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  detailLevel,
  isSuperAdmin = false,
  signal,
} = {}) {
  return async (dispatch, getState) => {
    const channel = getState().reports?.broadsheet;
    const targetSchoolId = schoolId ?? channel?.schoolId;
    const termId = academicTermId ?? channel?.academicTermId;
    const classId = schoolClassId ?? channel?.schoolClassId;
    const sessionId = academicSessionId ?? channel?.academicSessionId;
    const effectiveDetailLevel =
      detailLevel ?? channel?.detailLevel ?? BROADSHEET_DETAIL_LEVELS.SUMMARY;

    if (!targetSchoolId || !termId || !classId) {
      return null;
    }

    const reqSeq = `fetch-b-${nextBroadsheetSeq++}`;
    dispatch(fetchBroadsheetStarted({ reqSeq, schoolId: targetSchoolId }));

    try {
      const data = await getBroadsheetReport({
        schoolId: isSuperAdmin ? targetSchoolId : undefined,
        academicSessionId: sessionId || undefined,
        academicTermId: Number(termId),
        schoolClassId: Number(classId),
        detailLevel: effectiveDetailLevel,
        signal,
      });

      dispatch(
        fetchBroadsheetSucceeded({
          reqSeq,
          schoolId: targetSchoolId,
          data,
        })
      );
      return data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(
          fetchBroadsheetFailed({
            reqSeq,
            schoolId: targetSchoolId,
            error: normalized.message,
            errorInfo: normalized,
          })
        );
      }
      throw normalized;
    }
  };
}

export function fetchMasterSheetReport({
  schoolId,
  academicSessionId,
  academicTermId,
  schoolClassId,
  isSuperAdmin = false,
  signal,
} = {}) {
  return async (dispatch, getState) => {
    const channel = getState().reports?.masterSheet;
    const targetSchoolId = schoolId ?? channel?.schoolId;
    const termId = academicTermId ?? channel?.academicTermId;
    const classId = schoolClassId ?? channel?.schoolClassId;
    const sessionId = academicSessionId ?? channel?.academicSessionId;

    if (!targetSchoolId || !termId || !classId) {
      return null;
    }

    const reqSeq = `fetch-m-${nextMasterSheetSeq++}`;
    dispatch(fetchMasterSheetStarted({ reqSeq, schoolId: targetSchoolId }));

    try {
      const data = await getMasterSheetReport({
        schoolId: isSuperAdmin ? targetSchoolId : undefined,
        academicSessionId: sessionId || undefined,
        academicTermId: Number(termId),
        schoolClassId: Number(classId),
        signal,
      });

      dispatch(
        fetchMasterSheetSucceeded({
          reqSeq,
          schoolId: targetSchoolId,
          data,
        })
      );
      return data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        dispatch(
          fetchMasterSheetFailed({
            reqSeq,
            schoolId: targetSchoolId,
            error: normalized.message,
            errorInfo: normalized,
          })
        );
      }
      throw normalized;
    }
  };
}

// =============================================================================
// Selectors
// =============================================================================

export const selectBroadsheetState = (state) => state.reports?.broadsheet;
export const selectMasterSheetState = (state) => state.reports?.masterSheet;

export default reportsSlice.reducer;
