import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Outlet, redirect, useNavigate } from "react-router-dom";
import { getSchools } from "../api/schoolsApi";
import store from "../app/store";
import Sidebar from "../components/dashboardLayoutComponents/Sidebar";
import TopNav from "../components/dashboardLayoutComponents/TopNav";
import {
  DASHBOARD_NAV_ITEMS,
  getVisibleNavItems,
} from "../components/dashboardLayoutComponents/navigationConfig";
import {
  clearActiveSchool,
  clearAuthState,
  selectActiveSchool,
  selectAuth,
  selectCanSwitchSchool,
  setActiveSchool,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";
import styles from "./DashboardLayoutPage.module.css";

const MOBILE_MEDIA_QUERY = "(max-width: 768px)";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  const user = await store.dispatch(
    ensureAuthInitialized({ signal: request?.signal })
  );

  if (!user) {
    const url = new URL(request.url);
    const redirectTo = `${url.pathname}${url.search}`;
    return redirect(
      `/login${redirectTo && redirectTo !== "/dashboard" ? `?from=${encodeURIComponent(redirectTo)}` : ""}`
    );
  }

  if (user.must_change_password) {
    return redirect("/change-password");
  }

  return { user };
}

function DashboardLayoutPage() {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [schools, setSchools] = useState([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");
  const schoolsAbortRef = useRef(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    user: currentUser,
    status,
    mustChangePassword,
    schoolDeactivated,
  } = useSelector(selectAuth);
  const activeSchool = useSelector(selectActiveSchool);
  const canSwitchSchool = useSelector(selectCanSwitchSchool);
  const visibleNavItems = getVisibleNavItems(DASHBOARD_NAV_ITEMS, currentUser);

  useEffect(() => {
    return () => {
      if (schoolsAbortRef.current) {
        schoolsAbortRef.current.abort();
      }
    };
  }, []);

  const handleLoadSchools = useCallback(async () => {
    if (!canSwitchSchool) {
      return;
    }

    if (schoolsAbortRef.current) {
      schoolsAbortRef.current.abort();
    }
    const controller = new AbortController();
    schoolsAbortRef.current = controller;

    setSchoolsLoading(true);
    setSchoolsError("");

    try {
      const data = await getSchools({ signal: controller.signal });
      if (!controller.signal.aborted) {
        setSchools(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      if (!error?.isCanceled) {
        setSchoolsError(error?.message || "Unable to load available schools.");
      }
    } finally {
      if (!controller.signal.aborted) {
        setSchoolsLoading(false);
      }
    }
  }, [canSwitchSchool]);

  function handleSelectSchool(school) {
    dispatch(setActiveSchool(school));
  }

  function handleClearSchool() {
    dispatch(clearActiveSchool());
  }

  useEffect(() => {
    if (mustChangePassword) {
      navigate("/change-password", { replace: true });
      return;
    }

    if (schoolDeactivated || status === "unauthenticated" || !currentUser) {
      navigate("/login", { replace: true });
    }
  }, [mustChangePassword, schoolDeactivated, status, currentUser, navigate]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }

    const mobileMedia = window.matchMedia(MOBILE_MEDIA_QUERY);

    function handleViewportChange(event) {
      if (!event.matches) {
        setIsMobileDrawerOpen(false);
      }
    }

    mobileMedia.addEventListener("change", handleViewportChange);
    return () => {
      mobileMedia.removeEventListener("change", handleViewportChange);
    };
  }, []);

  function handleToggleMobileDrawer() {
    setIsMobileDrawerOpen((prev) => !prev);
  }

  function handleCloseMobileDrawer() {
    setIsMobileDrawerOpen(false);
  }

  function handleLogout() {
    dispatch(clearAuthState());
    navigate("/login", { replace: true });
  }

  return (
    <div className={styles.layoutShell}>
      <Sidebar
        navItems={visibleNavItems}
        isMobileOpen={isMobileDrawerOpen}
        onCloseMobile={handleCloseMobileDrawer}
      />

      <div className={styles.mainColumn}>
        <TopNav
          isMobileDrawerOpen={isMobileDrawerOpen}
          onToggleMobileDrawer={handleToggleMobileDrawer}
          user={currentUser}
          activeSchool={activeSchool}
          canSelectSchool={canSwitchSchool}
          schools={schools}
          schoolsLoading={schoolsLoading}
          schoolsError={schoolsError}
          onLoadSchools={handleLoadSchools}
          onSelectSchool={handleSelectSchool}
          onClearSchool={handleClearSchool}
          onLogout={handleLogout}
        />

        <main className={styles.mainContent}>
          <div className={styles.contentArea}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default DashboardLayoutPage;
