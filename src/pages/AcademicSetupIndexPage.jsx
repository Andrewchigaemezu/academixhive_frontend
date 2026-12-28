import { useSelector } from "react-redux";
import { Navigate, redirect } from "react-router-dom";
import store from "../app/store";
import AcademicSetupShell from "../components/AcademicSetup/AcademicSetupShell";
import { resolveAcademicAuthContext } from "../api/academicSetupApi";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  const user = await store.dispatch(
    ensureAuthInitialized({ signal: request.signal })
  );
  if (!user) {
    return null;
  }

  const state = store.getState();
  const ctx = resolveAcademicAuthContext(
    user,
    selectUserRoles(state),
    selectUserPermissions(state),
    selectActiveSchool(state)
  );

  if (ctx.canManageSessions) {
    return redirect("/dashboard/academic/sessions");
  }
  if (ctx.canManageClasses) {
    return redirect("/dashboard/academic/classes");
  }
  if (ctx.canManageSubjects) {
    return redirect("/dashboard/academic/subjects");
  }
  return null;
}

export default function AcademicSetupIndexPage() {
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

  if (authContext.canManageSessions) {
    return <Navigate to="/dashboard/academic/sessions" replace />;
  }
  if (authContext.canManageClasses) {
    return <Navigate to="/dashboard/academic/classes" replace />;
  }
  if (authContext.canManageSubjects) {
    return <Navigate to="/dashboard/academic/subjects" replace />;
  }

  return <AcademicSetupShell authContext={authContext} />;
}
