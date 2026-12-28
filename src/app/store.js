import { configureStore } from "@reduxjs/toolkit";
import { registerAuthInterceptorHandlers } from "../api/apiClient";
import authReducer, {
  markPasswordChangeRequired,
  markSchoolDeactivated,
  sessionInvalidated,
} from "../features/auth/authSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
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
