import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  getMyTeachingAssignments,
  resolveTeacherAssignmentAuthContext,
} from "../api/teacherAssignmentsApi";
import store from "../app/store";
import MyTeachingAssignments from "../components/TeacherAssignments/MyTeachingAssignments";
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
        isTeacher: false,
        teacher: null,
        formAssignments: [],
        subjectAssignments: [],
        errorMessage: "",
        errorStatus: null,
      };
    }

    const state = store.getState();
    const authCtx = resolveTeacherAssignmentAuthContext(
      user,
      selectUserRoles(state),
      selectUserPermissions(state),
      selectActiveSchool(state)
    );

    if (!authCtx.isTeacher) {
      return {
        isTeacher: false,
        teacher: null,
        formAssignments: [],
        subjectAssignments: [],
        errorMessage: "",
        errorStatus: null,
      };
    }

    const data = await getMyTeachingAssignments({ signal: request.signal });
    return {
      isTeacher: true,
      teacher: data?.teacher || null,
      formAssignments: Array.isArray(data?.form_teacher_assignments)
        ? data.form_teacher_assignments
        : [],
      subjectAssignments: Array.isArray(data?.subject_teacher_assignments)
        ? data.subject_teacher_assignments
        : [],
      errorMessage: "",
      errorStatus: null,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isTeacher: true,
        teacher: null,
        formAssignments: [],
        subjectAssignments: [],
        errorMessage: "",
        errorStatus: null,
      };
    }

    return {
      isTeacher: true,
      teacher: null,
      formAssignments: [],
      subjectAssignments: [],
      errorMessage:
        normalized.message || "Unable to load your teaching assignments.",
      errorStatus: normalized.status ?? null,
    };
  }
}

export default function MyTeachingAssignmentsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authCtx = resolveTeacherAssignmentAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/my-assignments";
  const isRefreshing = revalidator.state === "loading";

  return (
    <MyTeachingAssignments
      isTeacher={authCtx.isTeacher}
      teacher={loaderData.teacher}
      formAssignments={loaderData.formAssignments}
      subjectAssignments={loaderData.subjectAssignments}
      errorMessage={loaderData.errorMessage || ""}
      errorStatus={loaderData.errorStatus ?? null}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onRetry={() => revalidator.revalidate()}
    />
  );
}
