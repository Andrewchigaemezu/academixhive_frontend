import { useSelector } from "react-redux";
import { useLoaderData } from "react-router-dom";
import { resolveScratchCardAuthContext } from "../api/scratchCardsApi";
import store from "../app/store";
import ScratchCardsWorkspace from "../components/ScratchCards/ScratchCardsWorkspace";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectAuth,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isAuthenticated: false,
        authError: "",
      };
    }

    const state = store.getState();
    const authCtx = resolveScratchCardAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    return {
      isAuthenticated: true,
      canManageScratchCards: authCtx.canManageScratchCards,
      authError: "",
    };
  } catch (error) {
    return {
      isAuthenticated: false,
      canManageScratchCards: false,
      authError:
        error?.message || "Unable to verify Scratch Cards workspace access.",
    };
  }
}

export default function ScratchCardsPage() {
  const loaderData = useLoaderData() || {};
  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);
  const auth = useSelector(selectAuth);
  const isAuthLoading = auth?.initialLoading || auth?.status === "loading";

  if (!user && !isAuthLoading) {
    return (
      <FormError
        variant="error"
        title="Authentication required"
        message={
          loaderData.authError ||
          "Please sign in to access the Scratch Cards workspace."
        }
      />
    );
  }

  const authContext = resolveScratchCardAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  return (
    <ScratchCardsWorkspace
      authContext={authContext}
      loaderAuthError={loaderData.authError || ""}
    />
  );
}
