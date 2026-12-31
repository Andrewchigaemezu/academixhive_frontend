import { useSelector } from "react-redux";
import { useLoaderData } from "react-router-dom";
import { resolvePrimaryDashboardRole } from "../api/dashboardApi";
import store from "../app/store";
import FormError from "../components/shared/FormError";
import {
  selectCurrentUser,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";
import IctAdminOverviewPage, {
  loader as ictAdminOverviewLoader,
} from "./IctAdminOverviewPage";
import PrincipalOverviewPage, {
  loader as principalOverviewLoader,
} from "./PrincipalOverviewPage";
import SuperAdminOverviewPage, {
  loader as superAdminOverviewLoader,
} from "./SuperAdminOverviewPage";
import TeacherOverviewPage, {
  loader as teacherOverviewLoader,
} from "./TeacherOverviewPage";

const ROLE_LOADERS = {
  SUPER_ADMIN: superAdminOverviewLoader,
  PRINCIPAL: principalOverviewLoader,
  ICT_ADMIN: ictAdminOverviewLoader,
  TEACHER: teacherOverviewLoader,
};

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  const user = await store.dispatch(
    ensureAuthInitialized({ signal: request.signal })
  );

  if (!user) {
    return { primaryRole: null };
  }

  const reduxRoles = selectUserRoles(store.getState());
  const primaryRole = resolvePrimaryDashboardRole(user, reduxRoles);
  const roleLoader = primaryRole ? ROLE_LOADERS[primaryRole] : null;

  if (!roleLoader) {
    return { primaryRole: null };
  }

  const rolePageData = await roleLoader({ request });
  return {
    ...rolePageData,
    primaryRole,
  };
}

export default function DashboardOverviewPage() {
  const loaderData = useLoaderData() || {};
  const user = useSelector(selectCurrentUser);
  const reduxRoles = useSelector(selectUserRoles);

  const primaryRole =
    resolvePrimaryDashboardRole(user, reduxRoles) ||
    loaderData.primaryRole ||
    null;

  switch (primaryRole) {
    case "SUPER_ADMIN":
      return <SuperAdminOverviewPage />;
    case "PRINCIPAL":
      return <PrincipalOverviewPage />;
    case "ICT_ADMIN":
      return <IctAdminOverviewPage />;
    case "TEACHER":
      return <TeacherOverviewPage />;
    default:
      return (
        <FormError
          variant="warning"
          title="Dashboard overview unavailable"
          message="Your account does not match a supported dashboard role. Please sign out and sign back in or contact your school administrator."
        />
      );
  }
}
