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
  exportMasterSheetReport,
  isReportCoverageBlockedError,
  resolveReportsAuthContext,
  triggerReportFileDownload,
} from "../api/reportsApi";
import store from "../app/store";
import MasterSheetView from "../components/Reports/MasterSheetView";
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
  fetchMasterSheetFailed,
  fetchMasterSheetReport,
  resetMasterSheetForSchool,
  selectMasterSheetState,
  updateMasterSheetContext,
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
        error?.message || "Unable to verify Master Sheet workspace access.",
    };
  }
}

export default function MasterSheetPage() {
  const loaderData = useLoaderData() || {};
  const dispatch = useDispatch();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);
  const auth = useSelector(selectAuth);
  const masterSheet = useSelector(selectMasterSheetState);

  const isAuthLoading = auth?.initialLoading || auth?.status === "loading";
  const authContext = resolveReportsAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const { isSuperAdmin, canViewMasterSheets, targetSchoolId } = authContext;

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

  // Reset Redux Master Sheet state whenever targetSchoolId changes.
  useEffect(() => {
    if (!canViewMasterSheets) {
      return;
    }
    if (masterSheet.schoolId !== targetSchoolId) {
      reportAbortRef.current?.abort();
      exportAbortRef.current?.abort();
      dispatch(resetMasterSheetForSchool(targetSchoolId));
    }
  }, [canViewMasterSheets, masterSheet.schoolId, targetSchoolId, dispatch]);

  // Load academic sessions for authorized target school.
  useEffect(() => {
    if (!canViewMasterSheets || !targetSchoolId) {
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
  }, [canViewMasterSheets, isSuperAdmin, targetSchoolId]);

  // Load academic terms & classes when selected session changes.
  const selectedSessionId = masterSheet.academicSessionId;
  useEffect(() => {
    if (!canViewMasterSheets || !targetSchoolId || !selectedSessionId) {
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
  }, [canViewMasterSheets, isSuperAdmin, targetSchoolId, selectedSessionId]);

  // Fetch Master Sheet report automatically whenever complete valid context is selected.
  const { academicTermId, schoolClassId } = masterSheet;
  useEffect(() => {
    if (
      !canViewMasterSheets ||
      !targetSchoolId ||
      masterSheet.schoolId !== targetSchoolId ||
      !academicTermId ||
      !schoolClassId
    ) {
      return undefined;
    }

    reportAbortRef.current?.abort();
    const controller = new AbortController();
    reportAbortRef.current = controller;

    dispatch(
      fetchMasterSheetReport({
        schoolId: targetSchoolId,
        academicSessionId: selectedSessionId,
        academicTermId,
        schoolClassId,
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
    canViewMasterSheets,
    targetSchoolId,
    masterSheet.schoolId,
    selectedSessionId,
    academicTermId,
    schoolClassId,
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
          "Please sign in to access Master Sheet reports."
        }
      />
    );
  }

  function handleSessionChange(nextSessionId) {
    setExportError(null);
    setTerms([]);
    setClasses([]);
    dispatch(
      updateMasterSheetContext({
        academicSessionId: nextSessionId,
        academicTermId: "",
        schoolClassId: "",
      })
    );
  }

  function handleTermChange(nextTermId) {
    setExportError(null);
    dispatch(
      updateMasterSheetContext({
        academicTermId: nextTermId,
      })
    );
  }

  function handleClassChange(nextClassId) {
    setExportError(null);
    dispatch(
      updateMasterSheetContext({
        schoolClassId: nextClassId,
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
      fetchMasterSheetReport({
        schoolId: targetSchoolId,
        academicSessionId: selectedSessionId,
        academicTermId,
        schoolClassId,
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
      const { blob, filename } = await exportMasterSheetReport({
        schoolId: isSuperAdmin ? targetSchoolId : undefined,
        academicSessionId: selectedSessionId || undefined,
        academicTermId,
        schoolClassId,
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
            fetchMasterSheetFailed({
              reqSeq: masterSheet.requestSeq,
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
      reportType="mastersheet"
      title="Class Master Sheet"
      subtitle="Inspect the authoritative full assessment ledger with CA, Exam, Total, Grade, Remark, subject class statistics, and Excel/CSV export."
      badgeLabel="Master Sheet"
      authContext={authContext}
      loaderAuthError={loaderData.authError || ""}
      sessions={sessions}
      terms={terms}
      classes={classes}
      selectedSessionId={selectedSessionId}
      selectedTermId={academicTermId}
      selectedClassId={schoolClassId}
      loadingMeta={loadingMeta}
      metaError={metaError}
      isLoadingReport={masterSheet.loading}
      exportLoadingFormat={exportLoadingFormat}
      exportError={exportError}
      hasReportData={Boolean(masterSheet.data)}
      reportError={masterSheet.error}
      reportErrorInfo={masterSheet.errorInfo}
      onSessionChange={handleSessionChange}
      onTermChange={handleTermChange}
      onClassChange={handleClassChange}
      onLoadReport={handleManualRefresh}
      onExport={handleExport}
    >
      <MasterSheetView
        data={masterSheet.data}
        isLoading={masterSheet.loading}
        hasSelectedContext={hasSelectedContext}
        hasError={Boolean(masterSheet.error || masterSheet.errorInfo || exportError)}
      />
    </ReportContextHeader>
  );
}
