import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLoaderData } from "react-router-dom";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  exportBroadsheetReport,
  isReportCoverageBlockedError,
  resolveReportsAuthContext,
  triggerReportFileDownload,
} from "../api/reportsApi";
import store from "../app/store";
import BroadsheetView from "../components/Reports/BroadsheetView";
import ReportContextHeader from "../components/Reports/ReportContextHeader";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectAuth,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";
import {
  fetchBroadsheetFailed,
  fetchBroadsheetReport,
  resetBroadsheetForSchool,
  selectBroadsheetState,
  updateBroadsheetContext,
} from "../features/reports/reportsSlice";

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

    return {
      isAuthenticated: true,
      authError: "",
    };
  } catch (error) {
    return {
      isAuthenticated: false,
      authError:
        error?.message || "Unable to verify Broadsheet workspace access.",
    };
  }
}

export default function BroadsheetPage() {
  const loaderData = useLoaderData() || {};
  const dispatch = useDispatch();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);
  const auth = useSelector(selectAuth);
  const broadsheet = useSelector(selectBroadsheetState);

  const isAuthLoading = auth?.initialLoading || auth?.status === "loading";
  const authContext = resolveReportsAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const { isSuperAdmin, canViewBroadsheets, targetSchoolId } = authContext;

  const [sessions, setSessions] = useState([]);
  const [terms, setTerms] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [exportLoadingFormat, setExportLoadingFormat] = useState("");
  const [exportError, setExportError] = useState(null);

  const reportAbortRef = useRef(null);
  const exportAbortRef = useRef(null);

  useEffect(() => {
    return () => {
      reportAbortRef.current?.abort();
      exportAbortRef.current?.abort();
    };
  }, []);

  // Reset Redux Broadsheet state whenever targetSchoolId changes.
  useEffect(() => {
    if (!canViewBroadsheets) {
      return;
    }
    if (broadsheet.schoolId !== targetSchoolId) {
      reportAbortRef.current?.abort();
      exportAbortRef.current?.abort();
      dispatch(resetBroadsheetForSchool(targetSchoolId));
    }
  }, [canViewBroadsheets, broadsheet.schoolId, targetSchoolId, dispatch]);

  // Load academic sessions for authorized target school.
  useEffect(() => {
    if (!canViewBroadsheets || !targetSchoolId) {
      return undefined;
    }

    const controller = new AbortController();

    getAcademicSessions({
      schoolId: isSuperAdmin ? targetSchoolId : undefined,
      signal: controller.signal,
    })
      .then((list) => {
        if (!controller.signal.aborted) {
          setSessions(Array.isArray(list) ? list : []);
          setMetaError("");
          setLoadingMeta(false);
        }
      })
      .catch((error) => {
        const normalized = normalizeApiError(error);
        if (!normalized.isCanceled && !controller.signal.aborted) {
          setMetaError(normalized.message);
          setLoadingMeta(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [canViewBroadsheets, isSuperAdmin, targetSchoolId]);

  // Load academic terms & classes when selected session changes.
  const selectedSessionId = broadsheet.academicSessionId;
  useEffect(() => {
    if (!canViewBroadsheets || !targetSchoolId || !selectedSessionId) {
      return undefined;
    }

    const controller = new AbortController();

    Promise.all([
      getAcademicTerms(Number(selectedSessionId), { signal: controller.signal }),
      getAcademicClasses(
        {
          academicSessionId: Number(selectedSessionId),
          schoolId: isSuperAdmin ? Number(targetSchoolId) : undefined,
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
  }, [canViewBroadsheets, isSuperAdmin, targetSchoolId, selectedSessionId]);

  // Fetch Broadsheet report automatically whenever complete valid context is selected.
  const { academicTermId, schoolClassId, detailLevel } = broadsheet;
  useEffect(() => {
    if (
      !canViewBroadsheets ||
      !targetSchoolId ||
      broadsheet.schoolId !== targetSchoolId ||
      !academicTermId ||
      !schoolClassId
    ) {
      return undefined;
    }

    reportAbortRef.current?.abort();
    const controller = new AbortController();
    reportAbortRef.current = controller;

    dispatch(
      fetchBroadsheetReport({
        schoolId: targetSchoolId,
        academicSessionId: selectedSessionId,
        academicTermId,
        schoolClassId,
        detailLevel,
        isSuperAdmin,
        signal: controller.signal,
      })
    ).catch(() => {
      // Error & access denial state managed inside Redux slice.
    });

    return () => {
      controller.abort();
    };
  }, [
    canViewBroadsheets,
    targetSchoolId,
    broadsheet.schoolId,
    selectedSessionId,
    academicTermId,
    schoolClassId,
    detailLevel,
    isSuperAdmin,
    dispatch,
  ]);

  if (!user && !isAuthLoading) {
    return (
      <FormError
        variant="error"
        title="Authentication required"
        message={
          loaderData.authError ||
          "Please sign in to access Broadsheet reports."
        }
      />
    );
  }

  function handleSessionChange(nextSessionId) {
    setExportError(null);
    setTerms([]);
    setClasses([]);
    dispatch(
      updateBroadsheetContext({
        academicSessionId: nextSessionId,
        academicTermId: "",
        schoolClassId: "",
      })
    );
  }

  function handleTermChange(nextTermId) {
    setExportError(null);
    dispatch(
      updateBroadsheetContext({
        academicTermId: nextTermId,
      })
    );
  }

  function handleClassChange(nextClassId) {
    setExportError(null);
    dispatch(
      updateBroadsheetContext({
        schoolClassId: nextClassId,
      })
    );
  }

  function handleDetailLevelChange(nextDetailLevel) {
    setExportError(null);
    dispatch(
      updateBroadsheetContext({
        detailLevel: nextDetailLevel,
      })
    );
  }

  function handleManualRefresh() {
    if (!targetSchoolId || !academicTermId || !schoolClassId) {
      return;
    }
    setExportError(null);
    reportAbortRef.current?.abort();
    const controller = new AbortController();
    reportAbortRef.current = controller;

    dispatch(
      fetchBroadsheetReport({
        schoolId: targetSchoolId,
        academicSessionId: selectedSessionId,
        academicTermId,
        schoolClassId,
        detailLevel,
        isSuperAdmin,
        signal: controller.signal,
      })
    ).catch(() => {});
  }

  async function handleExport(format) {
    if (!targetSchoolId || !academicTermId || !schoolClassId) {
      return;
    }
    setExportError(null);
    setExportLoadingFormat(format);

    exportAbortRef.current?.abort();
    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const { blob, filename } = await exportBroadsheetReport({
        schoolId: isSuperAdmin ? targetSchoolId : undefined,
        academicSessionId: selectedSessionId || undefined,
        academicTermId,
        schoolClassId,
        detailLevel,
        format,
        signal: controller.signal,
      });
      triggerReportFileDownload(blob, filename);
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setExportError(normalized);
        if (isReportCoverageBlockedError(normalized)) {
          dispatch(
            fetchBroadsheetFailed({
              reqSeq: broadsheet.requestSeq,
              schoolId: targetSchoolId,
              error: normalized.message,
              errorInfo: normalized,
            })
          );
        }
      }
    } finally {
      if (!controller.signal.aborted) {
        setExportLoadingFormat("");
      }
    }
  }

  const hasSelectedContext = Boolean(
    targetSchoolId && selectedSessionId && academicTermId && schoolClassId
  );

  return (
    <ReportContextHeader
      reportType="broadsheet"
      title="Class Broadsheet"
      subtitle="Inspect tabular cross-subject student performance matrices with Summary and Full CA/Exam/Grade detail levels, or export official spreadsheets."
      badgeLabel="Broadsheet"
      authContext={authContext}
      loaderAuthError={loaderData.authError || ""}
      sessions={sessions}
      terms={terms}
      classes={classes}
      selectedSessionId={selectedSessionId}
      selectedTermId={academicTermId}
      selectedClassId={schoolClassId}
      detailLevel={detailLevel}
      showDetailLevelSelector
      loadingMeta={loadingMeta}
      metaError={metaError}
      isLoadingReport={broadsheet.loading}
      exportLoadingFormat={exportLoadingFormat}
      exportError={exportError}
      hasReportData={Boolean(broadsheet.data)}
      reportError={broadsheet.error}
      reportErrorInfo={broadsheet.errorInfo}
      onSessionChange={handleSessionChange}
      onTermChange={handleTermChange}
      onClassChange={handleClassChange}
      onDetailLevelChange={handleDetailLevelChange}
      onLoadReport={handleManualRefresh}
      onExport={handleExport}
    >
      <BroadsheetView
        data={broadsheet.data}
        isLoading={broadsheet.loading}
        hasSelectedContext={hasSelectedContext}
        hasError={Boolean(broadsheet.error || broadsheet.errorInfo || exportError)}
      />
    </ReportContextHeader>
  );
}
