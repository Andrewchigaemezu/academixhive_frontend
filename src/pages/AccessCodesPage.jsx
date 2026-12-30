import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  ACCESS_CODE_STATUSES,
  listSchoolAccessCodes,
  VALID_ACCESS_CODE_STATUS_LIST,
} from "../api/schoolAccessCodeApi";
import store from "../app/store";
import AccessCodes from "../components/AccessCodes/AccessCodes";
import { selectCurrentUser, selectUserRoles } from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

const VALID_STATUS_SET = new Set(VALID_ACCESS_CODE_STATUS_LIST);

function parsePositiveInt(raw, fallback) {
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return fallback;
  }
  const num = Number(raw.trim());
  return Number.isSafeInteger(num) && num > 0 ? num : fallback;
}

function readSettledTotal(result) {
  if (result?.status === "fulfilled" && typeof result.value?.total === "number") {
    return result.value.total;
  }
  return null;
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
        summary: null,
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
        summary: null,
        statusFilter: "",
        errorMessage: "",
      };
    }

    const url = new URL(request.url);
    const rawStatus = (url.searchParams.get("status") || "").trim().toUpperCase();
    const statusFilter = VALID_STATUS_SET.has(rawStatus) ? rawStatus : "";
    const page = parsePositiveInt(url.searchParams.get("page"), 1);
    const perPage = Math.min(
      100,
      parsePositiveInt(url.searchParams.get("per_page"), 20)
    );

    const [
      mainResult,
      totalAllResult,
      activeResult,
      reservedResult,
      redeemedResult,
      revokedResult,
      expiredResult,
    ] = await Promise.allSettled([
      listSchoolAccessCodes({
        status: statusFilter || undefined,
        page,
        perPage,
        signal: request.signal,
      }),
      statusFilter
        ? listSchoolAccessCodes({
            page: 1,
            perPage: 1,
            signal: request.signal,
          })
        : Promise.resolve(null),
      listSchoolAccessCodes({
        status: ACCESS_CODE_STATUSES.ACTIVE,
        page: 1,
        perPage: 1,
        signal: request.signal,
      }),
      listSchoolAccessCodes({
        status: ACCESS_CODE_STATUSES.RESERVED,
        page: 1,
        perPage: 1,
        signal: request.signal,
      }),
      listSchoolAccessCodes({
        status: ACCESS_CODE_STATUSES.REDEEMED,
        page: 1,
        perPage: 1,
        signal: request.signal,
      }),
      listSchoolAccessCodes({
        status: ACCESS_CODE_STATUSES.REVOKED,
        page: 1,
        perPage: 1,
        signal: request.signal,
      }),
      listSchoolAccessCodes({
        status: ACCESS_CODE_STATUSES.EXPIRED,
        page: 1,
        perPage: 1,
        signal: request.signal,
      }),
    ]);

    if (request.signal?.aborted) {
      return {
        isSuperAdmin: true,
        items: [],
        pagination: { page: 1, per_page: 20, total: 0, total_pages: 1 },
        summary: null,
        statusFilter,
        errorMessage: "",
      };
    }

    if (mainResult.status === "rejected") {
      throw mainResult.reason;
    }

    const data = mainResult.value;
    const pagination = {
      page: data?.page ?? page,
      per_page: data?.per_page ?? perPage,
      total: data?.total ?? 0,
      total_pages: data?.pages ?? 1,
    };

    const summary = {
      total: statusFilter
        ? readSettledTotal(totalAllResult)
        : typeof data?.total === "number"
          ? data.total
          : null,
      active: readSettledTotal(activeResult),
      reserved: readSettledTotal(reservedResult),
      redeemed: readSettledTotal(redeemedResult),
      revoked: readSettledTotal(revokedResult),
      expired: readSettledTotal(expiredResult),
    };

    return {
      isSuperAdmin: true,
      items: Array.isArray(data?.items) ? data.items : [],
      pagination,
      summary,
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
        summary: null,
        statusFilter: "",
        errorMessage: "",
      };
    }

    return {
      isSuperAdmin: true,
      items: [],
      pagination: { page: 1, per_page: 20, total: 0, total_pages: 1 },
      summary: null,
      statusFilter: "",
      errorMessage:
        normalized.message ||
        "Unable to load school access codes right now. Please try again.",
    };
  }
}

export default function AccessCodesPage() {
  const loaderData = useLoaderData() || {};
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [, setSearchParams] = useSearchParams();
  const reduxRoles = useSelector(selectUserRoles);
  const currentUser = useSelector(selectCurrentUser);

  const isSuperAdmin =
    typeof loaderData.isSuperAdmin === "boolean"
      ? loaderData.isSuperAdmin
      : Array.isArray(reduxRoles) && reduxRoles.includes("SUPER_ADMIN");

  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/access-codes";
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
    <AccessCodes
      isSuperAdmin={isSuperAdmin}
      currentUser={currentUser}
      items={loaderData.items}
      pagination={loaderData.pagination}
      summary={loaderData.summary}
      statusFilter={loaderData.statusFilter || ""}
      errorMessage={loaderData.errorMessage || ""}
      isLoading={isLoading}
      isRefreshing={isRefreshing}
      onStatusFilterChange={(nextStatus) =>
        updateQuery(nextStatus, 1, loaderData.pagination?.per_page ?? 20)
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
