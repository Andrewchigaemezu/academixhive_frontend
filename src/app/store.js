import { configureStore } from "@reduxjs/toolkit";
import { registerAuthInterceptorHandlers } from "../api/apiClient";
import authReducer, {
  markPasswordChangeRequired,
  markSchoolDeactivated,
  sessionInvalidated,
} from "../features/auth/authSlice";
import reportsReducer from "../features/reports/reportsSlice";
import scratchCardsReducer from "../features/scratchCards/scratchCardsSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    reports: reportsReducer,
    scratchCards: scratchCardsReducer,
  },
});

registerAuthInterceptorHandlers({
  onUnauthorized: (error) => {
    store.dispatch(sessionInvalidated(error));
  },
  onPasswordChangeRequired: (error) => {
    store.dispatch(markPasswordChangeRequired(error));
  },
  onSchoolDeactivated: (error) => {
    store.dispatch(markSchoolDeactivated(error));
  },
});

export default store;
