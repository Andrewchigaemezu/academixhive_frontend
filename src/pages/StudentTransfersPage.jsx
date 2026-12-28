import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useLoaderData, useRevalidator } from "react-router-dom";
import {
  getAcademicClasses,
  getAcademicSessions,
  getAcademicTerms,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import {
  bulkTransferStudents,
  isScoreDeletionConfirmationError,
  listStudents,
  resolveStudentAuthContext,
} from "../api/studentsApi";
import store from "../app/store";
import FormError from "../components/shared/FormError";
import StudentManagementShell from "../components/StudentManagement/StudentManagementShell";
import TransferWizard from "../components/StudentManagement/TransferWizard";
import {
  selectActiveSchool,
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
        loadedSchoolId: null,
        sessions: [],
        errorMessage: "",
      };
    }

    const state = store.getState();
    const authCtx = resolveStudentAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canMoveStudents || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        sessions: [],
        errorMessage: "",
      };
    }

    const schoolParam = authCtx.isSuperAdmin
      ? authCtx.targetSchoolId
      : undefined;

    const sessionsList = await getAcademicSessions({
      schoolId: schoolParam,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      sessions: Array.isArray(sessionsList) ? sessionsList : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return { loadedSchoolId: null, sessions: [], errorMessage: "" };
    }
    return {
      loadedSchoolId: null,
      sessions: [],
      errorMessage:
        normalized.message || "Unable to load sessions for transfers.",
    };
  }
}

export default function StudentTransfersPage() {
  const loaderData = useLoaderData() || {};
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveStudentAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const [sourceState, setSourceState] = useState({
    sessionId: "",
    termId: "",
    classId: "",
    terms: [],
    classes: [],
    students: [],
  });
  const [loadingSourceOptions, setLoadingSourceOptions] = useState(false);
  const [loadingSourceStudents, setLoadingSourceStudents] = useState(false);
  const [sourceError, setSourceError] = useState("");

  const [destState, setDestState] = useState({
    sessionId: "",
    termId: "",
    classId: "",
    terms: [],
    classes: [],
  });
  const [loadingDestOptions, setLoadingDestOptions] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transferError, setTransferError] = useState("");
  const [scoreConfirmationPrompt, setScoreConfirmationPrompt] = useState("");
  const [transferResult, setTransferResult] = useState(null);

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

  async function handleSourceSessionChange(nextSessionId) {
    setSourceError("");
    setTransferError("");
    setTransferResult(null);

    if (!nextSessionId) {
      setSourceState({
        sessionId: "",
        termId: "",
        classId: "",
        terms: [],
        classes: [],
        students: [],
      });
      return;
    }

    setSourceState({
      sessionId: String(nextSessionId),
      termId: "",
      classId: "",
      terms: [],
      classes: [],
      students: [],
    });
    setLoadingSourceOptions(true);

    try {
      const [termsList, classesList] = await Promise.all([
        getAcademicTerms(Number(nextSessionId)),
        getAcademicClasses({
          academicSessionId: Number(nextSessionId),
          schoolId: schoolParam,
        }),
      ]);

      setSourceState({
        sessionId: String(nextSessionId),
        termId: "",
        classId: "",
        terms: Array.isArray(termsList) ? termsList : [],
        classes: Array.isArray(classesList) ? classesList : [],
        students: [],
      });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSourceError(
        normalized.message || "Unable to load source terms and classes."
      );
    } finally {
      setLoadingSourceOptions(false);
    }
  }

  async function fetchSourcePlacementStudents(sessionId, termId, classId) {
    if (!sessionId || !termId || !classId) {
      return;
    }

    setLoadingSourceStudents(true);
    setSourceError("");

    try {
      const list = await listStudents({
        schoolId: schoolParam,
        academicSessionId: Number(sessionId),
        academicTermId: Number(termId),
        schoolClassId: Number(classId),
        isActive: "true",
      });

      setSourceState((prev) => ({
        ...prev,
        students: Array.isArray(list) ? list : [],
      }));
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSourceError(
        normalized.message || "Unable to load students for source placement."
      );
    } finally {
      setLoadingSourceStudents(false);
    }
  }

  async function handleSourceTermChange(nextTermId) {
    setSourceError("");
    setTransferError("");
    setTransferResult(null);

    setSourceState((prev) => ({
      ...prev,
      termId: String(nextTermId || ""),
      students: [],
    }));

    if (sourceState.sessionId && nextTermId && sourceState.classId) {
      await fetchSourcePlacementStudents(
        sourceState.sessionId,
        nextTermId,
        sourceState.classId
      );
    }
  }

  async function handleSourceClassChange(nextClassId) {
    setSourceError("");
    setTransferError("");
    setTransferResult(null);

    setSourceState((prev) => ({
      ...prev,
      classId: String(nextClassId || ""),
      students: [],
    }));

    if (sourceState.sessionId && sourceState.termId && nextClassId) {
      await fetchSourcePlacementStudents(
        sourceState.sessionId,
        sourceState.termId,
        nextClassId
      );
    }
  }

  async function handleDestSessionChange(nextSessionId) {
    setTransferError("");
    if (!nextSessionId) {
      setDestState({
        sessionId: "",
        termId: "",
        classId: "",
        terms: [],
        classes: [],
      });
      return;
    }

    setDestState({
      sessionId: String(nextSessionId),
      termId: "",
      classId: "",
      terms: [],
      classes: [],
    });
    setLoadingDestOptions(true);

    try {
      const [termsList, classesList] = await Promise.all([
        getAcademicTerms(Number(nextSessionId)),
        getAcademicClasses({
          academicSessionId: Number(nextSessionId),
          schoolId: schoolParam,
        }),
      ]);

      setDestState({
        sessionId: String(nextSessionId),
        termId: "",
        classId: "",
        terms: Array.isArray(termsList) ? termsList : [],
        classes: Array.isArray(classesList) ? classesList : [],
      });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setTransferError(
        normalized.message || "Unable to load destination terms and classes."
      );
    } finally {
      setLoadingDestOptions(false);
    }
  }

  async function handleExecuteTransfer({
    source,
    destination,
    student_ids,
    confirm_score_deletion,
  }) {
    if (isSubmitting) {
      return { status: "ignored" };
    }

    setIsSubmitting(true);
    setTransferError("");
    setTransferResult(null);

    try {
      const res = await bulkTransferStudents({
        source,
        destination,
        student_ids,
        confirm_score_deletion,
      });

      setScoreConfirmationPrompt("");
      setTransferResult(res);
      await fetchSourcePlacementStudents(
        source.academic_session_id,
        source.academic_term_id,
        source.school_class_id
      );
      return { status: "success", result: res };
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (
        !confirm_score_deletion &&
        isScoreDeletionConfirmationError(normalized.message)
      ) {
        setScoreConfirmationPrompt(normalized.message);
        return { status: "score-confirmation-required" };
      }

      setScoreConfirmationPrompt("");
      setTransferError(
        normalized.message || "Unable to execute bulk student transfer."
      );
      return { status: "error" };
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <StudentManagementShell
      authContext={authContext}
      sectionTitle="Student Transfers & Promotions"
      sectionDescription="Move placed students between classes within a term or promote cohorts across terms and academic sessions."
    >
      {!authContext.canMoveStudents ? (
        <FormError
          variant="error"
          title="Student transfer permission required"
          message="Your account does not hold move_students permission to transfer or promote students."
        />
      ) : loaderData.errorMessage ? (
        <FormError
          variant="error"
          title="Unable to initialize transfer workflow"
          message={loaderData.errorMessage}
        />
      ) : (loaderData.sessions || []).length === 0 ? (
        <div>
          <FormError
            variant="warning"
            title="Academic sessions required"
            message="Configure academic sessions, terms, and classes before transferring or promoting students."
          />
          <div style={{ marginTop: "1.2rem" }}>
            <Link to="/dashboard/academic/sessions">
              Go to Academic Sessions →
            </Link>
          </div>
        </div>
      ) : (
        <TransferWizard
          sessions={loaderData.sessions}
          sourceTerms={sourceState.terms}
          sourceClasses={sourceState.classes}
          sourceSessionId={sourceState.sessionId}
          sourceTermId={sourceState.termId}
          sourceClassId={sourceState.classId}
          sourceStudents={sourceState.students}
          loadingSourceOptions={loadingSourceOptions}
          loadingSourceStudents={loadingSourceStudents}
          sourceError={sourceError}
          destTerms={destState.terms}
          destClasses={destState.classes}
          destSessionId={destState.sessionId}
          destTermId={destState.termId}
          destClassId={destState.classId}
          loadingDestOptions={loadingDestOptions}
          isSubmitting={isSubmitting}
          transferError={transferError}
          scoreConfirmationPrompt={scoreConfirmationPrompt}
          transferResult={transferResult}
          onSourceSessionChange={handleSourceSessionChange}
          onSourceTermChange={handleSourceTermChange}
          onSourceClassChange={handleSourceClassChange}
          onDestSessionChange={handleDestSessionChange}
          onDestTermChange={(termId) =>
            setDestState((prev) => ({ ...prev, termId: String(termId || "") }))
          }
          onDestClassChange={(classId) =>
            setDestState((prev) => ({ ...prev, classId: String(classId || "") }))
          }
          onExecuteTransfer={handleExecuteTransfer}
          onDismissScoreWarning={() => setScoreConfirmationPrompt("")}
        />
      )}
    </StudentManagementShell>
  );
}
