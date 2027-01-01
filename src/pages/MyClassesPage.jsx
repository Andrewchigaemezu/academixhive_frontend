import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import { getEligibleFormAssignments } from "../api/studentsApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import MyClassesOverview from "../components/MyClasses/MyClassesOverview";
import {
  selectCurrentUser,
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
        formAssignments: [],
        errorMessage: "",
      };
    }

    const roles = selectUserRoles(store.getState());
    const isAdmin =
      roles.includes("SUPER_ADMIN") ||
      roles.includes("PRINCIPAL") ||
      roles.includes("ICT_ADMIN");
    const isTeacher = !isAdmin && roles.includes("TEACHER");

    if (!isTeacher) {
      return {
        isTeacher: false,
        formAssignments: [],
        errorMessage: "",
      };
    }

    const data = await getMyTeachingAssignments({ signal: request.signal });
    const eligibleAssignments = getEligibleFormAssignments(
      data?.form_teacher_assignments
    );

    return {
      isTeacher: true,
      formAssignments: eligibleAssignments,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isTeacher: true,
        formAssignments: [],
        errorMessage: "",
      };
    }

    return {
      isTeacher: true,
      formAssignments: [],
      errorMessage:
        normalized.message || "Unable to load your Form Teacher classes.",
    };
  }
}

export default function MyClassesPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);

  const isTeacher =
    typeof loaderData.isTeacher === "boolean"
      ? loaderData.isTeacher
      : Array.isArray(roles) &&
        roles.includes("TEACHER") &&
        !roles.includes("SUPER_ADMIN") &&
        !roles.includes("PRINCIPAL") &&
        !roles.includes("ICT_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/my-classes";
  const isRefreshing = revalidator.state === "loading";

  return (
    <MyClassesOverview
      isTeacher={isTeacher}
      user={user}
      school={user?.school || null}
      formAssignments={loaderData.formAssignments || []}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onRetry={() => revalidator.revalidate()}
    />
  );
}
