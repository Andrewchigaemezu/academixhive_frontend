import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  findEligibleFormAssignmentById,
  listStudents,
  resolveStudentAuthContext,
} from "../api/studentsApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import FormTeacherClassDetails from "../components/MyClasses/FormTeacherClassDetails";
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
        isTeacher: false,
        assignment: null,
        students: [],
        assignmentError: "",
        studentsError: "",
      };
    }

    const state = store.getState();
    const roles = selectUserRoles(state);
    const isAdmin =
      roles.includes("SUPER_ADMIN") ||
      roles.includes("PRINCIPAL") ||
      roles.includes("ICT_ADMIN");
    const isTeacher = !isAdmin && roles.includes("TEACHER");

    if (!isTeacher) {
      return {
        isTeacher: false,
        assignment: null,
        students: [],
        assignmentError: "",
        studentsError: "",
      };
    }

    const myData = await getMyTeachingAssignments({ signal: request.signal });
    const assignment = findEligibleFormAssignmentById(
      myData?.form_teacher_assignments,
      params.assignmentId
    );

    if (!assignment) {
      return {
        isTeacher: true,
        assignment: null,
        students: [],
        assignmentError:
          "This Form Teacher assignment was not found, belongs to another account, or is no longer active.",
        studentsError: "",
      };
    }

    try {
      const studentsList = await listStudents({
        academicSessionId: assignment.academic_session_id,
        academicTermId: assignment.academic_term_id,
        schoolClassId: assignment.school_class_id,
        isActive: true,
        signal: request.signal,
      });

      return {
        isTeacher: true,
        assignment,
        students: Array.isArray(studentsList) ? studentsList : [],
        assignmentError: "",
        studentsError: "",
      };
    } catch (studentErr) {
      const normalized = normalizeApiError(studentErr);
      if (normalized.isCanceled) {
        return {
          isTeacher: true,
          assignment,
          students: [],
          assignmentError: "",
          studentsError: "",
        };
      }

      return {
        isTeacher: true,
        assignment,
        students: [],
        assignmentError: "",
        studentsError:
          normalized.message ||
          "Unable to load the student roster for this class assignment.",
      };
    }
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isTeacher: true,
        assignment: null,
        students: [],
        assignmentError: "",
        studentsError: "",
      };
    }

    return {
      isTeacher: true,
      assignment: null,
      students: [],
      assignmentError:
        normalized.message ||
        "Unable to verify your Form Teacher assignment.",
      studentsError: "",
    };
  }
}

export default function FormTeacherClassDetailsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const assignment = loaderData.assignment || null;
  const authContext = resolveStudentAuthContext(
    user,
    roles,
    permissions,
    activeSchool,
    assignment ? [assignment] : []
  );

  const isTeacher =
    typeof loaderData.isTeacher === "boolean"
      ? loaderData.isTeacher
      : authContext.isTeacherOnly;

  const isLoading =
    navigation.state === "loading" &&
    Boolean(navigation.location?.pathname?.startsWith("/dashboard/my-classes/"));
  const isRefreshing = revalidator.state === "loading";

  return (
    <FormTeacherClassDetails
      isTeacher={isTeacher}
      user={user}
      school={user?.school || null}
      assignment={assignment}
      students={loaderData.students || []}
      canViewStudentProfile={authContext.canViewStudents}
      assignmentError={loaderData.assignmentError || ""}
      studentsError={loaderData.studentsError || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onRetry={() => revalidator.revalidate()}
    />
  );
}
