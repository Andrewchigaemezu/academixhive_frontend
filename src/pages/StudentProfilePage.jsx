import { useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useLocation,
  useNavigation,
  useRevalidator,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  deactivateStudent,
  findEligibleFormAssignmentById,
  formatStudentFullName,
  getStudent,
  reactivateStudent,
  resolveStudentAuthContext,
  updateStudent,
} from "../api/studentsApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import StudentManagementShell from "../components/StudentManagement/StudentManagementShell";
import StudentProfile from "../components/StudentManagement/StudentProfile";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request, params }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        teacherFormAssignments: null,
        originAssignment: null,
        student: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    const state = store.getState();
    const roles = selectUserRoles(state);
    const permissions = selectUserPermissions(state);
    const activeSchool = selectActiveSchool(state);

    let teacherFormAssignments = null;
    let originAssignment = null;
    const isAdmin =
      roles.includes("SUPER_ADMIN") ||
      roles.includes("PRINCIPAL") ||
      roles.includes("ICT_ADMIN");

    const url = new URL(request.url);
    const requestedAssignmentId = (
      url.searchParams.get("assignmentId") || ""
    ).trim();

    if (!isAdmin && roles.includes("TEACHER")) {
      try {
        const myData = await getMyTeachingAssignments({
          signal: request.signal,
        });
        teacherFormAssignments = Array.isArray(myData?.form_teacher_assignments)
          ? myData.form_teacher_assignments
          : [];
      } catch {
        teacherFormAssignments = [];
      }

      if (requestedAssignmentId) {
        originAssignment = findEligibleFormAssignmentById(
          teacherFormAssignments,
          requestedAssignmentId
        );
        if (!originAssignment) {
          return {
            teacherFormAssignments,
            originAssignment: null,
            student: null,
            errorMessage:
              "The requested Form Teacher class assignment is not active or authorized for your account.",
            errorStatus: 403,
          };
        }
      }
    }

    const authCtx = resolveStudentAuthContext(
      user,
      roles,
      permissions,
      activeSchool,
      teacherFormAssignments
    );

    if (!authCtx.canViewStudents) {
      return {
        teacherFormAssignments,
        originAssignment,
        student: null,
        errorMessage:
          "Your account does not hold permission to view student profiles.",
        errorStatus: 403,
      };
    }

    const student = await getStudent(params.id, { signal: request.signal });

    return {
      teacherFormAssignments,
      originAssignment,
      student,
      errorMessage: "",
      errorStatus: null,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        teacherFormAssignments: null,
        originAssignment: null,
        student: null,
        errorMessage: "",
        errorStatus: null,
      };
    }

    return {
      teacherFormAssignments: null,
      originAssignment: null,
      student: null,
      errorMessage:
        normalized.message || "Unable to load this student profile.",
      errorStatus: normalized.status ?? null,
    };
  }
}

export default function StudentProfilePage() {
  const loaderData = useLoaderData() || {};
  const location = useLocation();
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveStudentAuthContext(
    user,
    roles,
    permissions,
    activeSchool,
    loaderData.teacherFormAssignments
  );

  const [isUpdating, setIsUpdating] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);

  const student = loaderData.student || null;
  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname?.startsWith("/dashboard/students/");
  const isRefreshing = revalidator.state === "loading";

  const displayedFeedback = actionFeedback || location.state?.feedback || null;

  async function handleUpdateBiodata(values) {
    if (!student?.id || isUpdating) {
      return;
    }

    setIsUpdating(true);
    setUpdateError("");
    setActionFeedback(null);

    try {
      const updated = await updateStudent(student.id, values);
      setActionFeedback({
        type: "success",
        title: "Student profile updated",
        message: `Updated biodata for ${formatStudentFullName(updated)}.`,
      });
      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setUpdateError(
        normalized.message || "Unable to update student biodata."
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleToggleStatus(targetStudent) {
    if (!targetStudent?.id || isTogglingStatus) {
      return false;
    }

    const currentlyActive = targetStudent.is_active !== false;
    setIsTogglingStatus(true);
    setActionFeedback(null);

    try {
      const updated = currentlyActive
        ? await deactivateStudent(targetStudent.id)
        : await reactivateStudent(targetStudent.id);

      setActionFeedback({
        type: "success",
        title: currentlyActive ? "Student deactivated" : "Student reactivated",
        message: `${formatStudentFullName(updated)} (${
          updated.registration_number
        }) is now ${currentlyActive ? "inactive" : "active"}.`,
      });
      revalidator.revalidate();
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setActionFeedback({
        type: "error",
        title: currentlyActive
          ? "Failed to deactivate student"
          : "Failed to reactivate student",
        message: normalized.message,
      });
      return false;
    } finally {
      setIsTogglingStatus(false);
    }
  }

  const profileBackLink = loaderData.originAssignment
    ? {
        to: `/dashboard/my-classes/${loaderData.originAssignment.assignment_id}`,
        label: `Back to ${loaderData.originAssignment.class_name}`,
      }
    : authContext.isTeacherOnly
      ? { to: "/dashboard/my-classes", label: "Back to My Classes" }
      : { to: "/dashboard/students", label: "Back to Student Directory" };

  return (
    <StudentManagementShell
      authContext={authContext}
      sectionTitle={
        student ? formatStudentFullName(student) : "Student Profile"
      }
      sectionDescription="Inspect student biodata, edit supported identity fields, and manage student active status."
      backLink={profileBackLink}
      showTabs={false}
      requireSchoolContext={false}
    >
      <StudentProfile
        authContext={authContext}
        student={student}
        errorMessage={loaderData.errorMessage || ""}
        errorStatus={loaderData.errorStatus ?? null}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        isUpdating={isUpdating}
        isTogglingStatus={isTogglingStatus}
        updateError={updateError}
        feedback={displayedFeedback}
        onUpdateBiodata={handleUpdateBiodata}
        onToggleStatus={handleToggleStatus}
        onRetry={() => {
          setActionFeedback(null);
          revalidator.revalidate();
        }}
      />
    </StudentManagementShell>
  );
}
