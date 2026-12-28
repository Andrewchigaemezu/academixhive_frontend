import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import { getSchoolApplications } from "../api/schoolRegistrationsApi";
import store from "../app/store";
import SchoolApplications from "../components/SchoolApplications/SchoolApplications";
import { selectUserRoles } from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

const VALID_STATUS_FILTERS = new Set(["PENDING", "APPROVED", "REJECTED"]);

function parsePositiveInt(raw, fallback) {
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return fallback;
  }
  const num = Number(raw.trim());
  return Number.isSafeInteger(num) && num > 0 ? num : fallback;
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isSuperAdmin: false,
        items: [],
        pagination: { page: 1, per_page: 20, total: 0, total_pages: 1 },
        statusFilter: "",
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
        items: [],
        pagination: { page: 1, per_page: 20, total: 0, total_pages: 1 },
        statusFilter: "",
        errorMessage: "",
      };
    }

    const url = new URL(request.url);
    const rawStatus = (url.searchParams.get("status") || "").trim().toUpperCase();
    const statusFilter = VALID_STATUS_FILTERS.has(rawStatus) ? rawStatus : "";
    const page = parsePositiveInt(url.searchParams.get("page"), 1);
    const perPage = Math.min(
      100,
      parsePositiveInt(url.searchParams.get("per_page"), 20)
    );

    const data = await getSchoolApplications({
      status: statusFilter || undefined,
      page,
      perPage,
      signal: request.signal,
    });

    const pagination = data?.pagination || {
      page: data?.page ?? page,
      per_page: data?.per_page ?? perPage,
      total: data?.total ?? 0,
      total_pages: data?.pages ?? 1,
    };

    return {
      isSuperAdmin: true,
      items: Array.isArray(data?.items) ? data.items : [],
      pagination,
      statusFilter,
      errorMessage: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isSuperAdmin: true,
        items: [],
        pagination: { page: 1, per_page: 20, total: 0, total_pages: 1 },
        statusFilter: "",
        errorMessage: "",
      };
    }

    return {
      isSuperAdmin: true,
      items: [],
      pagination: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      statusFilter: "",
      errorMessage:
        normalized.message ||
        "Unable to load school registration applications right now.",
    };
  }
}

export default function SchoolApplicationsPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [, setSearchParams] = useSearchParams();
  const reduxRoles = useSelector(selectUserRoles);

  const isSuperAdmin =
    typeof loaderData.isSuperAdmin === "boolean"
      ? loaderData.isSuperAdmin
      : Array.isArray(reduxRoles) && reduxRoles.includes("SUPER_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/applications";
  const isRefreshing = revalidator.state === "loading";

  function updateQuery(nextStatus, nextPage, nextPerPage) {
    const params = {};
    if (nextStatus) {
      params.status = nextStatus;
    }
    if (nextPage > 1) {
      params.page = String(nextPage);
    }
    if (nextPerPage && nextPerPage !== 20) {
      params.per_page = String(nextPerPage);
    }
    setSearchParams(params);
  }

  return (
    <SchoolApplications
      isSuperAdmin={isSuperAdmin}
      items={loaderData.items}
      pagination={loaderData.pagination}
      statusFilter={loaderData.statusFilter || ""}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onStatusFilterChange={(nextStatus) =>
        updateQuery(
          nextStatus,
          1,
          loaderData.pagination?.per_page ?? 20
        )
      }
      onPageChange={(nextPage) =>
        updateQuery(
          loaderData.statusFilter || "",
          nextPage,
          loaderData.pagination?.per_page ?? 20
        )
      }
      onPerPageChange={(nextPerPage) =>
        updateQuery(loaderData.statusFilter || "", 1, nextPerPage)
      }
      onRetry={() => revalidator.revalidate()}
    />
  );
}
