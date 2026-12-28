import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  liftClassTermScoreEntry,
  liftGlobalScoreEntry,
  listScoreEntrySuspensions,
  getScoreEntrySuspensionStatus,
  resolveScoreEntryAuthContext,
  suspendClassTermScoreEntry,
  suspendGlobalScoreEntry,
} from "../api/scoreEntryApi";
import store from "../app/store";
import ScoreEntryControl from "../components/ScoreEntry/ScoreEntryControl";
import ScoreEntryShell from "../components/ScoreEntry/ScoreEntryShell";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyControlPayload(loadedSchoolId = null, errorMessage = "") {
  return {
    loadedSchoolId,
    sessions: [],
    globalStatus: null,
    globalStatusError: errorMessage,
    selectedSessionId: "",
    terms: [],
    selectedTermId: "",
    classes: [],
    selectedClassId: "",
    classTermStatus: null,
    classTermStatusError: "",
    suspensions: [],
    suspensionsError: "",
    filterSessionId: "",
    filterTermId: "",
    filterClassId: "",
    filterScope: "",
    filterIsActive: "",
    filterTerms: [],
    filterClasses: [],
    classLabelMap: {},
    termLabelMap: {},
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return emptyControlPayload();
    }

    const state = store.getState();
    const authCtx = resolveScoreEntryAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canManageSuspensions || !authCtx.targetSchoolId) {
      return emptyControlPayload(authCtx.targetSchoolId);
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    const url = new URL(request.url);
    const reqSessionId = (url.searchParams.get("sessionId") || "").trim();
    const reqTermId = (url.searchParams.get("termId") || "").trim();
    const reqClassId = (url.searchParams.get("classId") || "").trim();

    const filterSessionId = (
      url.searchParams.get("filterSessionId") || ""
    ).trim();
    const filterTermId = (url.searchParams.get("filterTermId") || "").trim();
    const filterClassId = (url.searchParams.get("filterClassId") || "").trim();
    const filterScope = (url.searchParams.get("scope") || "").trim();
    const filterIsActive = (url.searchParams.get("isActive") || "").trim();

    const [sessionsList, globalRes, suspensionsRes] = await Promise.allSettled([
      getAcademicSessions({ schoolId: schoolParam, signal: request.signal }),
      getScoreEntrySuspensionStatus({
        schoolId: schoolParam,
        signal: request.signal,
      }),
      listScoreEntrySuspensions({
        schoolId: schoolParam,
        academicSessionId: filterSessionId || undefined,
        academicTermId: filterTermId || undefined,
        schoolClassId: filterClassId || undefined,
        scope: filterScope || undefined,
        isActive: filterIsActive || undefined,
        signal: request.signal,
      }),
    ]);

    const sessions =
      sessionsList.status === "fulfilled" && Array.isArray(sessionsList.value)
        ? sessionsList.value
        : [];

    const globalStatus =
      globalRes.status === "fulfilled" ? globalRes.value : null;
    const globalStatusError =
      globalRes.status === "rejected"
        ? normalizeApiError(globalRes.reason).message ||
          "Unable to verify global score suspension status."
        : "";

    const suspensions =
      suspensionsRes.status === "fulfilled" &&
      Array.isArray(suspensionsRes.value)
        ? suspensionsRes.value
        : [];
    const suspensionsError =
      suspensionsRes.status === "rejected"
        ? normalizeApiError(suspensionsRes.reason).message ||
          "Unable to load suspension records."
        : "";

    const selectedSession =
      sessions.find((s) => String(s.id) === reqSessionId) ||
      sessions.find((s) => s.is_active) ||
      sessions[0] ||
      null;

    // Fetch terms and classes across sessions so suspension history labels always resolve cleanly
    const sessionTermPairs = await Promise.all(
      sessions.map(async (session) => {
        try {
          const [tList, cList] = await Promise.all([
            getAcademicTerms(session.id, { signal: request.signal }),
            getAcademicClasses({
              academicSessionId: session.id,
              schoolId: schoolParam,
              signal: request.signal,
            }),
          ]);
          return {
            sessionId: String(session.id),
            sessionName: session.name,
            terms: Array.isArray(tList) ? tList : [],
            classes: Array.isArray(cList) ? cList : [],
          };
        } catch {
          return {
            sessionId: String(session.id),
            sessionName: session.name,
            terms: [],
            classes: [],
          };
        }
      })
    );

    const classLabelMap = {};
    const termLabelMap = {};
    for (const bundle of sessionTermPairs) {
      for (const cls of bundle.classes) {
        classLabelMap[String(cls.id)] =
          `${cls.level || ""} ${cls.arm || ""}`.trim() || "Class";
      }
      for (const term of bundle.terms) {
        termLabelMap[String(term.id)] = `${term.name} (${bundle.sessionName})`;
      }
    }

    const activeBundle = selectedSession
      ? sessionTermPairs.find((b) => b.sessionId === String(selectedSession.id))
      : null;

    const terms = activeBundle?.terms || [];
    const classes = activeBundle?.classes || [];

    const selectedTerm =
      terms.find((t) => String(t.id) === reqTermId) ||
      terms.find((t) => t.is_active) ||
      terms[0] ||
      null;
    const selectedClass =
      classes.find((c) => String(c.id) === reqClassId) || classes[0] || null;

    let classTermStatus = null;
    let classTermStatusError = "";
    if (selectedClass?.id && selectedTerm?.id) {
      try {
        classTermStatus = await getScoreEntrySuspensionStatus({
          schoolId: schoolParam,
          schoolClassId: selectedClass.id,
          academicTermId: selectedTerm.id,
          signal: request.signal,
        });
      } catch (err) {
        const norm = normalizeApiError(err);
        if (!norm.isCanceled) {
          classTermStatusError =
            norm.message ||
            "Unable to verify class-term score suspension status.";
        }
      }
    }

    const filterBundle = filterSessionId
      ? sessionTermPairs.find((b) => b.sessionId === filterSessionId)
      : activeBundle;

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions,
      globalStatus,
      globalStatusError,
      selectedSessionId: selectedSession ? String(selectedSession.id) : "",
      terms,
      selectedTermId: selectedTerm ? String(selectedTerm.id) : "",
      classes,
      selectedClassId: selectedClass ? String(selectedClass.id) : "",
      classTermStatus,
      classTermStatusError,
      suspensions,
      suspensionsError,
      filterSessionId,
      filterTermId,
      filterClassId,
      filterScope,
      filterIsActive,
      filterTerms: filterBundle?.terms || [],
      filterClasses: filterBundle?.classes || [],
      classLabelMap,
      termLabelMap,
    };
  } catch (error) {
    const norm = normalizeApiError(error);
    if (norm.isCanceled) {
      return emptyControlPayload();
    }
    return emptyControlPayload(
      null,
      norm.message || "Unable to load score entry controls."
    );
  }
}

export default function ScoreEntryControlPage() {
  const loaderData = useLoaderData() || emptyControlPayload();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();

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

  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const lastLoadedSchoolIdRef = useRef(loaderData.loadedSchoolId ?? null);
  useEffect(() => {
    if (
      authContext.isSuperAdmin &&
      authContext.targetSchoolId !== lastLoadedSchoolIdRef.current
    ) {
      lastLoadedSchoolIdRef.current = authContext.targetSchoolId;
      revalidator.revalidate();
    }
  }, [authContext.isSuperAdmin, authContext.targetSchoolId, revalidator]);

  const schoolParam = authContext.isSuperAdmin
    ? authContext.targetSchoolId
    : undefined;

  function patchSearchParams(updates) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v) {
        next.set(k, String(v));
      } else {
        next.delete(k);
      }
    }
    setSearchParams(next);
  }

  function handleSelectSession(sessionId) {
    patchSearchParams({ sessionId, termId: "", classId: "" });
  }

  function handleSelectTerm(termId) {
    patchSearchParams({ termId });
  }

  function handleSelectClass(classId) {
    patchSearchParams({ classId });
  }

  function handleFilterChange(field, value) {
    if (field === "academicSessionId") {
      patchSearchParams({
        filterSessionId: value,
        filterTermId: "",
        filterClassId: "",
      });
    } else if (field === "academicTermId") {
      patchSearchParams({ filterTermId: value });
    } else if (field === "schoolClassId") {
      patchSearchParams({ filterClassId: value });
    } else if (field === "scope") {
      patchSearchParams({ scope: value });
    } else if (field === "isActive") {
      patchSearchParams({ isActive: value });
    }
  }

  function handleClearFilters() {
    patchSearchParams({
      filterSessionId: "",
      filterTermId: "",
      filterClassId: "",
      scope: "",
      isActive: "",
    });
  }

  async function runSuspensionMutation(fn, successTitle, successMessage) {
    setIsMutating(true);
    setActionError("");
    setFeedback(null);

    try {
      await fn();
      setFeedback({
        variant: "success",
        title: successTitle,
        message: successMessage,
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setActionError(
        normalized.message || "Unable to update score entry suspension."
      );
      return false;
    } finally {
      setIsMutating(false);
    }
  }

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/scores/control";

  return (
    <ScoreEntryShell
      authContext={authContext}
      sectionTitle="Score Entry Control"
      sectionDescription="Suspend or lift school-wide and class-term score entry locks and audit suspension history."
    >
      <ScoreEntryControl
        canManageSuspensions={authContext.canManageSuspensions}
        sessions={loaderData.sessions}
        globalStatus={loaderData.globalStatus}
        loadingGlobalStatus={isLoading}
        globalStatusError={loaderData.globalStatusError}
        selectedSessionId={loaderData.selectedSessionId}
        terms={loaderData.terms}
        selectedTermId={loaderData.selectedTermId}
        classes={loaderData.classes}
        selectedClassId={loaderData.selectedClassId}
        loadingDependents={isLoading}
        classTermStatus={loaderData.classTermStatus}
        loadingClassTermStatus={isLoading}
        classTermStatusError={loaderData.classTermStatusError}
        suspensions={loaderData.suspensions}
        loadingSuspensions={isLoading || revalidator.state === "loading"}
        suspensionsError={loaderData.suspensionsError}
        filterSessionId={loaderData.filterSessionId}
        filterTermId={loaderData.filterTermId}
        filterClassId={loaderData.filterClassId}
        filterScope={loaderData.filterScope}
        filterIsActive={loaderData.filterIsActive}
        filterTerms={loaderData.filterTerms}
        filterClasses={loaderData.filterClasses}
        classLabelMap={loaderData.classLabelMap}
        termLabelMap={loaderData.termLabelMap}
        isMutating={isMutating}
        actionError={actionError}
        feedback={feedback}
        onSelectSession={handleSelectSession}
        onSelectTerm={handleSelectTerm}
        onSelectClass={handleSelectClass}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        onSuspendGlobal={(reason) =>
          runSuspensionMutation(
            () => suspendGlobalScoreEntry({ reason, schoolId: schoolParam }),
            "Global suspension activated",
            "Score entry is now suspended across the entire school."
          )
        }
        onLiftGlobal={() =>
          runSuspensionMutation(
            () => liftGlobalScoreEntry({ schoolId: schoolParam }),
            "Global suspension lifted",
            "School-wide score entry suspension has been lifted."
          )
        }
        onSuspendClassTerm={({ school_class_id, academic_term_id, reason }) =>
          runSuspensionMutation(
            () =>
              suspendClassTermScoreEntry({
                school_class_id,
                academic_term_id,
                reason,
                schoolId: schoolParam,
              }),
            "Class-term suspension activated",
            "Score entry is now suspended for the selected class and term."
          )
        }
        onLiftClassTerm={({ school_class_id, academic_term_id }) =>
          runSuspensionMutation(
            () =>
              liftClassTermScoreEntry({
                school_class_id,
                academic_term_id,
                schoolId: schoolParam,
              }),
            "Class-term suspension lifted",
            "Score entry suspension for the selected class and term has been lifted."
          )
        }
        onRefreshAll={() => revalidator.revalidate()}
      />
    </ScoreEntryShell>
  );
}
