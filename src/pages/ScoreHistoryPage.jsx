import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useLocation,
  useNavigation,
  useParams,
  useRevalidator,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  getScoreAuditHistory,
  resolveScoreEntryAuthContext,
} from "../api/scoreEntryApi";
import store from "../app/store";
import ScoreEntryShell from "../components/ScoreEntry/ScoreEntryShell";
import ScoreHistoryPanel from "../components/ScoreEntry/ScoreHistoryPanel";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ params, request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        loadedSchoolId: null,
        historyData: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    const state = store.getState();
    const authCtx = resolveScoreEntryAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (
      authCtx.isSuperAdminScoreReadRestricted ||
      !authCtx.canViewScoreHistory
    ) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        historyData: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    const data = await getScoreAuditHistory(params.scoreId, {
      schoolId: authCtx.isSuperAdmin ? authCtx.targetSchoolId : undefined,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      historyData: data,
      errorMessage: "",
      errorStatus: null,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        loadedSchoolId: null,
        historyData: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    return {
      loadedSchoolId: null,
      historyData: null,
      errorMessage: normalized.message || "Unable to load score history.",
      errorStatus: normalized.status ?? null,
    };
  }
}

export default function ScoreHistoryPage() {
  const { scoreId } = useParams();
  const location = useLocation();
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveScoreEntryAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const lastSchoolIdRef = useRef(loaderData.loadedSchoolId ?? null);
  useEffect(() => {
    if (
      authContext.isSuperAdmin &&
      authContext.targetSchoolId !== lastSchoolIdRef.current
    ) {
      lastSchoolIdRef.current = authContext.targetSchoolId;
      revalidator.revalidate();
    }
  }, [authContext.isSuperAdmin, authContext.targetSchoolId, revalidator]);

  const routeState = location.state || {};
  const isLoading = navigation.state === "loading";

  return (
    <ScoreEntryShell
      authContext={authContext}
      sectionTitle="Score Audit History"
      sectionDescription="Read-only chronological record of creation and modification events for this score."
      backLink={{
        to: authContext.isSuperAdminScoreReadRestricted
          ? "/dashboard/scores/control"
          : "/dashboard/scores",
        label: authContext.isSuperAdminScoreReadRestricted
          ? "Back to Score Entry Control"
          : "Back to Score Sheets",
      }}
      showTabs={!authContext.isSuperAdminScoreReadRestricted}
      requireSchoolContext={!authContext.isSuperAdminScoreReadRestricted}
    >
      {authContext.isSuperAdminScoreReadRestricted ? (
        <FormError
          variant="warning"
          title="Score History Restricted for SUPER_ADMIN"
          message="Direct student score browsing is restricted for SUPER_ADMIN until StudentSubjectScoreService enforces school ownership isolation."
        />
      ) : !authContext.canViewScoreHistory ? (
        <FormError
          variant="error"
          title="Permission required"
          message="Your account does not hold view_score_history permission."
        />
      ) : (
        <div
          style={{
            padding: "2.2rem",
            borderRadius: "1.3rem",
            border: "1px solid var(--border)",
            backgroundColor: "var(--surface)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <ScoreHistoryPanel
            scoreId={scoreId}
            studentName={routeState.studentName || ""}
            registrationNumber={routeState.registrationNumber || ""}
            subjectName={routeState.subjectName || ""}
            historyData={loaderData.historyData}
            isLoading={isLoading || revalidator.state === "loading"}
            errorMessage={loaderData.errorMessage || ""}
            errorStatus={loaderData.errorStatus ?? null}
            onRetry={() => revalidator.revalidate()}
          />
        </div>
      )}
    </ScoreEntryShell>
  );
}
