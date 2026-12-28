import { useState } from "react";
import { useSelector } from "react-redux";
import { useLoaderData, useNavigation, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  approveSchoolApplication,
  getSchoolApplicationById,
  rejectSchoolApplication,
  resendApplicationCredentials,
} from "../api/schoolRegistrationsApi";
import store from "../app/store";
import SchoolApplicationDetails from "../components/SchoolApplicationDetails/SchoolApplicationDetails";
import { selectUserRoles } from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function parseApplicationIdParam(rawId) {
  if (typeof rawId !== "string" || !/^\d+$/.test(rawId.trim())) {
    return null;
  }
  const parsed = Number(rawId.trim());
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ params, request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isSuperAdmin: false,
        application: null,
        errorMessage: "",
      };
    }

    const state = store.getState();
    const reduxRoles = selectUserRoles(state);
    const effectiveRoles =
      Array.isArray(reduxRoles) && reduxRoles.length > 0
        ? reduxRoles
        : Array.isArray(user.roles) && user.roles.length > 0
          ? user.roles
          : user.role
            ? [user.role]
            : [];

    const isSuperAdmin = effectiveRoles.includes("SUPER_ADMIN");
    if (!isSuperAdmin) {
      return {
        isSuperAdmin: false,
        application: null,
        errorMessage: "",
      };
    }

    const applicationId = parseApplicationIdParam(params?.applicationId);
    if (!applicationId) {
      return {
        isSuperAdmin: true,
        application: null,
        errorMessage: "Invalid school application identifier requested.",
      };
    }

    const application = await getSchoolApplicationById(applicationId, {
      signal: request.signal,
    });
    return {
      isSuperAdmin: true,
      application,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isSuperAdmin: true,
        application: null,
        errorMessage: "",
      };
    }

    return {
      isSuperAdmin: true,
      application: null,
      errorMessage:
        normalized.message ||
        "Unable to retrieve the requested school application.",
    };
  }
}

export default function SchoolApplicationDetailsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const reduxRoles = useSelector(selectUserRoles);

  const [overrideState, setOverrideState] = useState({
    baseApplication: null,
    updatedApplication: null,
  });
  const [isMutating, setIsMutating] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const application =
    overrideState.baseApplication === loaderData.application &&
    overrideState.updatedApplication
      ? overrideState.updatedApplication
      : loaderData.application || null;

  const isSuperAdmin =
    typeof loaderData.isSuperAdmin === "boolean"
      ? loaderData.isSuperAdmin
      : Array.isArray(reduxRoles) && reduxRoles.includes("SUPER_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname?.startsWith("/dashboard/applications/");
  const isRefreshing = revalidator.state === "loading";

  async function handleApprove() {
    if (!application?.id || isMutating) {
      return;
    }

    setIsMutating(true);
    setFeedback(null);

    try {
      const result = await approveSchoolApplication(application.id);
      if (result?.application) {
        setOverrideState({
          baseApplication: loaderData.application,
          updatedApplication: result.application,
        });
      }

      const emailStatus = result?.email_sent
        ? "Temporary Principal credentials were emailed to the applicant."
        : result?.email_error ||
          "School was provisioned, though credential email delivery needs attention.";

      setFeedback({
        type: "success",
        title: "Application approved & school provisioned",
        message: `${
          result?.school?.name || application.school_name
        } is now registered. ${emailStatus}`,
      });

      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Application approval failed",
        message:
          normalized.message ||
          "Could not approve this application. Please try again.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleReject(rejectionReason) {
    if (!application?.id || isMutating) {
      return;
    }

    setIsMutating(true);
    setFeedback(null);

    try {
      const result = await rejectSchoolApplication(application.id, {
        rejection_reason: rejectionReason,
      });
      if (result?.application) {
        setOverrideState({
          baseApplication: loaderData.application,
          updatedApplication: result.application,
        });
      }

      setFeedback({
        type: "success",
        title: "Application rejected",
        message:
          result?.message ||
          "Application status updated to REJECTED with documented reason.",
      });

      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Application rejection failed",
        message:
          normalized.message ||
          "Could not reject this application. Please try again.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleResendCredentials() {
    if (!application?.id || isMutating) {
      return;
    }

    setIsMutating(true);
    setFeedback(null);

    try {
      const result = await resendApplicationCredentials(application.id);
      if (result?.application) {
        setOverrideState({
          baseApplication: loaderData.application,
          updatedApplication: result.application,
        });
      }

      setFeedback({
        type: result?.email_sent ? "success" : "error",
        title: result?.email_sent
          ? "Temporary credentials resent"
          : "Password rotated, email delivery failed",
        message: result?.email_sent
          ? "A new temporary password was generated and emailed to the Principal."
          : result?.email_error ||
            "Temporary password was updated, but email delivery failed.",
      });

      revalidator.revalidate();
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFeedback({
        type: "error",
        title: "Could not resend credentials",
        message:
          normalized.message ||
          "Unable to resend Principal credentials right now.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <SchoolApplicationDetails
      isSuperAdmin={isSuperAdmin}
      application={application}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      isMutating={isMutating}
      feedback={feedback}
      onApprove={handleApprove}
      onReject={handleReject}
      onResendCredentials={handleResendCredentials}
      onRetry={() => {
        setFeedback(null);
        revalidator.revalidate();
      }}
    />
  );
}
