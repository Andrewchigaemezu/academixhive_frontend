import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  formatStaffRoleLabel,
  provisionStaff,
  resolveStaffAuthContext,
} from "../api/staffApi";
import store from "../app/store";
import AddStaff from "../components/StaffManagement/AddStaff";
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
    await store.dispatch(ensureAuthInitialized({ signal: request.signal }));
  } catch {
    // Route auth errors are handled by DashboardLayoutPage and component state.
  }
  return {};
}

export default function AddStaffPage() {
  const navigate = useNavigate();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveStaffAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  async function handleCreateStaff(values) {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setApiError("");

    try {
      const payload = {
        role: values.role,
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        phone: values.phone,
        ...(authContext.isSuperAdmin && authContext.targetSchoolId
          ? { school_id: authContext.targetSchoolId }
          : {}),
      };

      const created = await provisionStaff(payload);

      navigate("/dashboard/staff", {
        state: {
          feedback: {
            type: "success",
            title: "Staff account provisioned",
            message: `${created.full_name} (${created.email}) has been added as ${formatStaffRoleLabel(
              created.role
            )}.`,
          },
        },
      });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setApiError(
        normalized.message || "Unable to provision staff account right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AddStaff
      authContext={authContext}
      isSubmitting={isSubmitting}
      apiError={apiError}
      onCreateStaff={handleCreateStaff}
      onCancel={() => navigate("/dashboard/staff")}
    />
  );
}
