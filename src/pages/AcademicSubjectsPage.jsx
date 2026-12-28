import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import {
  createSubject,
  deleteSubject,
  getSubjects,
  updateSubject,
} from "../api/academicSetupApi";
import { normalizeApiError } from "../api/apiClient";
import store from "../app/store";
import AcademicSetupShell from "../components/AcademicSetup/AcademicSetupShell";
import { resolveAcademicAuthContext } from "../api/academicSetupApi";
import AcademicSubjects from "../components/AcademicSubjects/AcademicSubjects";
import FormError from "../components/shared/FormError";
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
      return { loadedSchoolId: null, subjects: [], errorMessage: "" };
    }

    const state = store.getState();
    const authCtx = resolveAcademicAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.canManageSubjects || !authCtx.targetSchoolId) {
      return {
        loadedSchoolId: authCtx.targetSchoolId,
        subjects: [],
        errorMessage: "",
      };
    }

    const subjects = await getSubjects({
      schoolId: authCtx.isSuperAdmin ? authCtx.targetSchoolId : undefined,
      signal: request.signal,
    });

    return {
      loadedSchoolId: authCtx.targetSchoolId,
      subjects: Array.isArray(subjects) ? subjects : [],
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return { loadedSchoolId: null, subjects: [], errorMessage: "" };
    }
    return {
      loadedSchoolId: null,
      subjects: [],
      errorMessage: normalized.message || "Unable to load subjects right now.",
    };
  }
}

export default function AcademicSubjectsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveAcademicAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const [isMutating, setIsMutating] = useState(false);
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

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/academic/subjects";
  const isRefreshing = revalidator.state === "loading";

  async function handleCreateSubject(payload) {
    setFeedback(null);
    const created = await createSubject({
      ...payload,
      school_id: authContext.isSuperAdmin ? authContext.targetSchoolId : undefined,
    });
    setFeedback({
      type: "success",
      title: "Subject added",
      message: `Subject "${created.name}" created.`,
    });
    revalidator.revalidate();
  }

  async function handleUpdateSubject(subjectId, payload) {
    setFeedback(null);
    const updated = await updateSubject(subjectId, payload);
    setFeedback({
      type: "success",
      title: "Subject updated",
      message: `Subject "${updated.name}" updated.`,
    });
    revalidator.revalidate();
  }

  async function handleDeleteSubject(subject) {
    if (isMutating) {
      return;
    }
    setIsMutating(true);
    setFeedback(null);
    try {
      await deleteSubject(subject.id);
      setFeedback({
        type: "success",
        title: "Subject deleted",
        message: `Subject "${subject.name}" deleted.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Cannot delete subject",
        message: normalized.message || "Could not delete subject.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <AcademicSetupShell
      authContext={authContext}
      sectionTitle="Academic Setup"
      sectionDescription="Configure and maintain the school’s subject curriculum catalog."
    >
      {!authContext.canManageSubjects ? (
        <FormError
          variant="error"
          title="Subjects permission required"
          message="Your role does not hold manage_subjects permission for this school."
        />
      ) : (
        <AcademicSubjects
          subjects={loaderData.subjects}
          errorMessage={loaderData.errorMessage || ""}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          isMutating={isMutating}
          feedback={feedback}
          onCreateSubject={handleCreateSubject}
          onUpdateSubject={handleUpdateSubject}
          onDeleteSubject={handleDeleteSubject}
          onRetry={() => {
            setFeedback(null);
            revalidator.revalidate();
          }}
        />
      )}
    </AcademicSetupShell>
  );
}
