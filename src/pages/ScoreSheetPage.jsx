import { useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  Link,
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
  getClassSubjectOfferings,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  bulkSaveStudentSubjectScores,
  createStudentSubjectScore,
  DEFAULT_ASSESSMENT_WEIGHTS,
  getScoreAuditHistory,
  getScoreEntrySuspensionStatus,
  getScoreSheet,
  resolveAssessmentWeights,
  resolveScoreEntryAuthContext,
  updateStudentSubjectScore,
} from "../api/scoreEntryApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import ScoreEntryShell from "../components/ScoreEntry/ScoreEntryShell";
import ScoreHistoryModal from "../components/ScoreEntry/ScoreHistoryModal";
import ScoreSheetSelector from "../components/ScoreEntry/ScoreSheetSelector";
import ScoreSheetTable from "../components/ScoreEntry/ScoreSheetTable";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyScoreSheetPayload(initialError = "") {
  return {
    loadedAt: Date.now(),
    sessions: [],
    selectedSessionId: "",
    terms: [],
    selectedTermId: "",
    classes: [],
    selectedClassId: "",
    offerings: [],
    selectedOfferingId: "",
    selectedContext: null,
    assessmentWeights: { ...DEFAULT_ASSESSMENT_WEIGHTS },
    students: [],
    initialError,
    dependentsError: "",
    offeringsError: "",
    sheetError: "",
    suspensionStatus: null,
    suspensionCheckError: "",
  };
}

function dedupeTeacherAssignments(assignments) {
  const sessionMap = new Map();
  for (const item of assignments) {
    if (!item || item.is_active === false) {
      continue;
    }
    const sid = String(item.academic_session_id);
    if (!sessionMap.has(sid)) {
      sessionMap.set(sid, {
        id: item.academic_session_id,
        name: item.session_name || "Session",
        is_active: false,
      });
    }
  }
  return Array.from(sessionMap.values());
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return emptyScoreSheetPayload();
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
      !authCtx.canAccessScoreSheetsPage
    ) {
      return emptyScoreSheetPayload();
    }

    const url = new URL(request.url);
    const reqSessionId = (url.searchParams.get("sessionId") || "").trim();
    const reqTermId = (url.searchParams.get("termId") || "").trim();
    const reqClassId = (url.searchParams.get("classId") || "").trim();
    const reqOfferingId = (url.searchParams.get("offeringId") || "").trim();

    let sessions = [];
    let selectedSession = null;
    let terms = [];
    let selectedTerm = null;
    let classes = [];
    let selectedClass = null;
    let offerings = [];
    let selectedOffering = null;
    let dependentsError = "";
    let offeringsError = "";

    if (authCtx.isTeacher) {
      const data = await getMyTeachingAssignments({ signal: request.signal });
      const rawSubjectAssignments = Array.isArray(
        data?.subject_teacher_assignments
      )
        ? data.subject_teacher_assignments.filter((a) => a.is_active !== false)
        : [];

      sessions = dedupeTeacherAssignments(rawSubjectAssignments);
      if (sessions.length === 0) {
        return emptyScoreSheetPayload();
      }

      selectedSession =
        sessions.find((s) => String(s.id) === reqSessionId) || sessions[0];

      const termMap = new Map();
      for (const a of rawSubjectAssignments) {
        if (String(a.academic_session_id) !== String(selectedSession.id)) {
          continue;
        }
        const tid = String(a.academic_term_id);
        if (!termMap.has(tid)) {
          termMap.set(tid, {
            id: a.academic_term_id,
            name: a.term_name || "Term",
            is_active: false,
          });
        }
      }
      terms = Array.from(termMap.values());
      selectedTerm =
        terms.find((t) => String(t.id) === reqTermId) || terms[0] || null;

      if (selectedTerm) {
        const classMap = new Map();
        for (const a of rawSubjectAssignments) {
          if (
            String(a.academic_session_id) !== String(selectedSession.id) ||
            String(a.academic_term_id) !== String(selectedTerm.id)
          ) {
            continue;
          }
          const cid = String(a.school_class_id);
          if (!classMap.has(cid)) {
            classMap.set(cid, {
              id: a.school_class_id,
              label: a.class_name || "Class",
            });
          }
        }
        classes = Array.from(classMap.values());
        selectedClass =
          classes.find((c) => String(c.id) === reqClassId) ||
          classes[0] ||
          null;
      }

      if (selectedTerm && selectedClass) {
        offerings = rawSubjectAssignments
          .filter(
            (a) =>
              String(a.academic_session_id) === String(selectedSession.id) &&
              String(a.academic_term_id) === String(selectedTerm.id) &&
              String(a.school_class_id) === String(selectedClass.id)
          )
          .map((a) => ({
            id: a.class_subject_offering_id,
            subject_id: a.subject_id,
            subject_name: a.subject_name,
            subject_code: a.subject_code,
            display_order: a.display_order ?? 0,
          }))
          .sort(
            (a, b) =>
              a.display_order - b.display_order ||
              String(a.subject_name).localeCompare(String(b.subject_name))
          );

        selectedOffering =
          offerings.find((o) => String(o.id) === reqOfferingId) ||
          offerings[0] ||
          null;
      }
    } else {
      const sessionsList = await getAcademicSessions({ signal: request.signal });
      sessions = Array.isArray(sessionsList) ? sessionsList : [];
      if (sessions.length === 0) {
        return emptyScoreSheetPayload();
      }

      selectedSession =
        sessions.find((s) => String(s.id) === reqSessionId) ||
        sessions.find((s) => s.is_active) ||
        sessions[0];

      try {
        const [termsList, classesList] = await Promise.all([
          getAcademicTerms(selectedSession.id, { signal: request.signal }),
          getAcademicClasses({
            academicSessionId: selectedSession.id,
            signal: request.signal,
          }),
        ]);

        terms = Array.isArray(termsList) ? termsList : [];
        const rawClasses = Array.isArray(classesList) ? classesList : [];
        classes = rawClasses.map((c) => ({
          id: c.id,
          label: `${c.level || ""} ${c.arm || ""}`.trim() || "Class",
        }));

        selectedTerm =
          terms.find((t) => String(t.id) === reqTermId) ||
          terms.find((t) => t.is_active) ||
          terms[0] ||
          null;
        selectedClass =
          classes.find((c) => String(c.id) === reqClassId) ||
          classes[0] ||
          null;
      } catch (depErr) {
        const norm = normalizeApiError(depErr);
        if (norm.isCanceled) {
          return emptyScoreSheetPayload();
        }
        dependentsError =
          norm.message || "Unable to load terms and classes for session.";
      }

      if (selectedTerm && selectedClass) {
        try {
          const rawOfferings = await getClassSubjectOfferings({
            schoolClassId: selectedClass.id,
            academicTermId: selectedTerm.id,
            isActive: true,
            signal: request.signal,
          });
          offerings = Array.isArray(rawOfferings)
            ? rawOfferings
                .filter((o) => o.is_active !== false)
                .map((o) => ({
                  id: o.id,
                  subject_id: o.subject_id,
                  subject_name: o.subject_name,
                  subject_code: o.subject_code,
                  display_order: o.display_order ?? 0,
                }))
            : [];
          selectedOffering =
            offerings.find((o) => String(o.id) === reqOfferingId) ||
            offerings[0] ||
            null;
        } catch (offErr) {
          const norm = normalizeApiError(offErr);
          if (norm.isCanceled) {
            return emptyScoreSheetPayload();
          }
          offeringsError =
            norm.message || "Unable to load active subject offerings.";
        }
      }
    }

    let students = [];
    let assessmentWeights = { ...DEFAULT_ASSESSMENT_WEIGHTS };
    let sheetError = "";
    let suspensionStatus = null;
    let suspensionCheckError = "";

    const selectedContext =
      selectedSession && selectedTerm && selectedClass && selectedOffering
        ? {
            sessionId: selectedSession.id,
            sessionName: selectedSession.name,
            termId: selectedTerm.id,
            termName: selectedTerm.name,
            schoolClassId: selectedClass.id,
            className: selectedClass.label,
            classSubjectOfferingId: selectedOffering.id,
            subjectName: selectedOffering.subject_name,
            subjectCode: selectedOffering.subject_code || "",
          }
        : null;

    if (selectedContext?.classSubjectOfferingId) {
      const [sheetResult, suspensionResult] = await Promise.allSettled([
        getScoreSheet({
          classSubjectOfferingId: selectedContext.classSubjectOfferingId,
          signal: request.signal,
        }),
        getScoreEntrySuspensionStatus({
          schoolClassId: selectedContext.schoolClassId,
          academicTermId: selectedContext.termId,
          signal: request.signal,
        }),
      ]);

      if (sheetResult.status === "fulfilled") {
        students = Array.isArray(sheetResult.value?.students)
          ? sheetResult.value.students
          : [];
        assessmentWeights = resolveAssessmentWeights(sheetResult.value);
      } else {
        const norm = normalizeApiError(sheetResult.reason);
        if (norm.isCanceled) {
          return emptyScoreSheetPayload();
        }
        sheetError = norm.message || "Unable to load score sheet.";
      }

      if (suspensionResult.status === "fulfilled") {
        suspensionStatus = suspensionResult.value;
      } else {
        const norm = normalizeApiError(suspensionResult.reason);
        if (norm.isCanceled) {
          return emptyScoreSheetPayload();
        }
        suspensionCheckError =
          norm.message || "Unable to verify score entry suspension status.";
      }
    }

    return {
      loadedAt: Date.now(),
      sessions,
      selectedSessionId: selectedSession ? String(selectedSession.id) : "",
      terms,
      selectedTermId: selectedTerm ? String(selectedTerm.id) : "",
      classes,
      selectedClassId: selectedClass ? String(selectedClass.id) : "",
      offerings,
      selectedOfferingId: selectedOffering ? String(selectedOffering.id) : "",
      selectedContext,
      assessmentWeights,
      students,
      initialError: "",
      dependentsError,
      offeringsError,
      sheetError,
      suspensionStatus,
      suspensionCheckError,
    };
  } catch (error) {
    const norm = normalizeApiError(error);
    if (norm.isCanceled) {
      return emptyScoreSheetPayload();
    }
    return emptyScoreSheetPayload(
      norm.message || "Unable to load score sheet selection options."
    );
  }
}

export default function ScoreSheetPage() {
  const loaderData = useLoaderData() || emptyScoreSheetPayload();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [, setSearchParams] = useSearchParams();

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

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveFeedback, setSaveFeedback] = useState(null);

  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyErrorStatus, setHistoryErrorStatus] = useState(null);
  const historyReqControllerRef = useRef(null);

  const isRouteLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/scores";
  const isRefreshing = revalidator.state === "loading";

  function updateCascadeParams(nextParams) {
    setSaveError("");
    setSaveFeedback(null);
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(nextParams)) {
      if (value) {
        params.set(key, String(value));
      }
    }
    setSearchParams(params);
  }

  function handleSelectSession(sessionId) {
    updateCascadeParams({ sessionId });
  }

  function handleSelectTerm(termId) {
    updateCascadeParams({
      sessionId: loaderData.selectedSessionId,
      termId,
    });
  }

  function handleSelectClass(classId) {
    updateCascadeParams({
      sessionId: loaderData.selectedSessionId,
      termId: loaderData.selectedTermId,
      classId,
    });
  }

  function handleSelectOffering(offeringId) {
    updateCascadeParams({
      sessionId: loaderData.selectedSessionId,
      termId: loaderData.selectedTermId,
      classId: loaderData.selectedClassId,
      offeringId,
    });
  }

  async function handleSaveScores(dirtyRows) {
    const offeringId = loaderData.selectedContext?.classSubjectOfferingId;
    if (!offeringId || !Array.isArray(dirtyRows) || dirtyRows.length === 0) {
      return;
    }

    setIsSaving(true);
    setSaveError("");
    setSaveFeedback(null);

    try {
      if (dirtyRows.length === 1) {
        const single = dirtyRows[0];
        if (!single.savedScore?.id) {
          await createStudentSubjectScore({
            student_id: single.student_id,
            class_subject_offering_id: offeringId,
            ca_score: single.values.ca_score,
            exam_score: single.values.exam_score,
          });
        } else {
          const patchPayload = {};
          if (single.values.ca_score !== single.savedScore.ca_score) {
            patchPayload.ca_score = single.values.ca_score;
          }
          if (single.values.exam_score !== single.savedScore.exam_score) {
            patchPayload.exam_score = single.values.exam_score;
          }
          if (Object.keys(patchPayload).length === 0) {
            setIsSaving(false);
            return;
          }
          await updateStudentSubjectScore(single.savedScore.id, patchPayload);
        }
      } else {
        await bulkSaveStudentSubjectScores({
          class_subject_offering_id: offeringId,
          scores: dirtyRows.map((row) => ({
            student_id: row.student_id,
            ca_score: row.values.ca_score,
            exam_score: row.values.exam_score,
          })),
        });
      }

      setSaveFeedback({
        variant: "success",
        title: "Scores saved",
        message: `Saved ${dirtyRows.length} student score ${
          dirtyRows.length === 1 ? "record" : "records"
        } successfully.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSaveError(
        normalized.message ||
          "Unable to save scores. Please check your permissions, lock status, and score values."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function loadScoreHistory(target) {
    if (!target?.scoreId) {
      return;
    }

    if (historyReqControllerRef.current) {
      historyReqControllerRef.current.abort();
    }
    const controller = new AbortController();
    historyReqControllerRef.current = controller;

    setHistoryTarget(target);
    setHistoryData(null);
    setHistoryError("");
    setHistoryErrorStatus(null);
    setHistoryLoading(true);

    try {
      const data = await getScoreAuditHistory(target.scoreId, {
        signal: controller.signal,
      });
      setHistoryData(data);
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.isCanceled) {
        return;
      }
      setHistoryError(
        normalized.message || "Unable to load score audit history."
      );
      setHistoryErrorStatus(normalized.status ?? null);
    } finally {
      if (historyReqControllerRef.current === controller) {
        setHistoryLoading(false);
      }
    }
  }

  function handleCloseHistoryModal() {
    if (historyReqControllerRef.current) {
      historyReqControllerRef.current.abort();
      historyReqControllerRef.current = null;
    }
    setHistoryTarget(null);
    setHistoryData(null);
    setHistoryError("");
    setHistoryErrorStatus(null);
    setHistoryLoading(false);
  }

  return (
    <ScoreEntryShell
      authContext={authContext}
      sectionTitle="Score Sheets & Score Entry"
      sectionDescription="Enter, inspect, and audit continuous assessment and exam scores per class subject offering."
      requireSchoolContext={!authContext.isSuperAdminScoreReadRestricted}
    >
      {authContext.isSuperAdminScoreReadRestricted ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
          <FormError
            variant="warning"
            title="Score Sheets Restricted for SUPER_ADMIN"
            message="Because backend StudentSubjectScoreService score and score-sheet endpoints do not enforce school ownership isolation for platform-level SUPER_ADMIN accounts, score sheet reading and entry are restricted here. You can still manage global and class-term score entry suspensions in Score Entry Control."
          />
          {authContext.canManageSuspensions && (
            <div>
              <Link
                to="/dashboard/scores/control"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0.95rem 1.6rem",
                  borderRadius: "0.9rem",
                  backgroundColor: "var(--primary)",
                  color: "var(--text-inverse)",
                  textDecoration: "none",
                  fontSize: "1.35rem",
                  fontWeight: 700,
                }}
              >
                Open Score Entry Control →
              </Link>
            </div>
          )}
        </div>
      ) : !authContext.canAccessScoreSheetsPage ? (
        <FormError
          variant="error"
          title="Score sheet access required"
          message="Your account does not hold view_score_sheets or enter_scores permission."
        />
      ) : (
        <>
          <ScoreSheetSelector
            isTeacher={authContext.isTeacher}
            sessions={loaderData.sessions}
            selectedSessionId={loaderData.selectedSessionId}
            terms={loaderData.terms}
            selectedTermId={loaderData.selectedTermId}
            classes={loaderData.classes}
            selectedClassId={loaderData.selectedClassId}
            offerings={loaderData.offerings}
            selectedOfferingId={loaderData.selectedOfferingId}
            loadingInitial={isRouteLoading}
            loadingDependents={isRouteLoading}
            loadingOfferings={isRouteLoading}
            initialError={loaderData.initialError}
            dependentsError={loaderData.dependentsError}
            offeringsError={loaderData.offeringsError}
            onSelectSession={handleSelectSession}
            onSelectTerm={handleSelectTerm}
            onSelectClass={handleSelectClass}
            onSelectOffering={handleSelectOffering}
            onRetryInitial={() => revalidator.revalidate()}
          />

          <ScoreSheetTable
            key={`${loaderData.selectedOfferingId || "none"}:${loaderData.loadedAt}`}
            selectedContext={loaderData.selectedContext}
            assessmentWeights={loaderData.assessmentWeights}
            students={loaderData.students}
            isLoading={isRouteLoading}
            isRefreshing={isRefreshing}
            sheetError={loaderData.sheetError}
            canEnterScores={authContext.canEnterScores}
            isSchoolAdmin={authContext.isSchoolAdmin}
            canViewScoreHistory={authContext.canViewScoreHistory}
            suspensionCheckLoading={isRouteLoading}
            suspensionCheckError={loaderData.suspensionCheckError}
            suspensionStatus={loaderData.suspensionStatus}
            isSaving={isSaving}
            saveError={saveError}
            saveFeedback={saveFeedback}
            onReloadSheet={() => revalidator.revalidate()}
            onRetrySuspensionCheck={() => revalidator.revalidate()}
            onSaveScores={handleSaveScores}
            onInspectHistory={loadScoreHistory}
          />

          <ScoreHistoryModal
            isOpen={Boolean(historyTarget)}
            target={historyTarget}
            historyData={historyData}
            isLoading={historyLoading}
            errorMessage={historyError}
            errorStatus={historyErrorStatus}
            onRetry={() => loadScoreHistory(historyTarget)}
            onClose={handleCloseHistoryModal}
          />
        </>
      )}
    </ScoreEntryShell>
  );
}
