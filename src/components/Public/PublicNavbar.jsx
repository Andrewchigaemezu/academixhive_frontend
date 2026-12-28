import { useEffect, useId, useState } from "react";
import { useSelector } from "react-redux";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { selectIsAuthenticated } from "../../features/auth/authSlice";
import P12 from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./PublicNavbar.module.css";

const SECTION_LINKS = [
  { id: "platform", label: "Platform" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How It Works" },
  { id: "who-it-serves", label: "Who It Serves" },
];

export function AcademixBrandMark({ className = "" }) {
  return (
    <span className={`${styles.brandMark} ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    </span>
  );
}

function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isLandingRoute = location.pathname === "/";

  useEffect(() => {
    if (!mobileOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  function scrollToElement(id) {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (!id) {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      return;
    }

    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  function handleHomeClick(event) {
    setMobileOpen(false);
    if (isLandingRoute) {
      event.preventDefault();
      navigate("/", { replace: true });
      scrollToElement(null);
    }
  }

  function handleSectionClick(event, sectionId) {
    setMobileOpen(false);
    if (isLandingRoute) {
      event.preventDefault();
      scrollToElement(sectionId);
    }
  }

  return (
    <header className={styles.header}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to content
      </a>

      <div className={styles.inner}>
        <Link
          to="/"
          onClick={handleHomeClick}
          className={styles.brand}
          aria-label="AcademixHive home"
        >
          <AcademixBrandMark />
          <span className={styles.brandText}>
            <span className={styles.brandName}>AcademixHive</span>
            <P12 className={styles.brandSub}>Academic Administration</P12>
          </span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Public navigation">
          <NavLink
            to="/"
            end
            onClick={handleHomeClick}
            className={({ isActive }) =>
              `${styles.navLink} ${isActive && !location.hash ? styles.navLinkActive : ""}`
            }
          >
            <P14 className={styles.navText}>Home</P14>
          </NavLink>

          {SECTION_LINKS.map((item) => {
            const href = `/#${item.id}`;
            const isHashActive = isLandingRoute && location.hash === `#${item.id}`;
            return (
              <Link
                key={item.id}
                to={href}
                onClick={(e) => handleSectionClick(e, item.id)}
                className={`${styles.navLink} ${
                  isHashActive ? styles.navLinkActive : ""
                }`}
              >
                <P14 className={styles.navText}>{item.label}</P14>
              </Link>
            );
          })}
        </nav>

        <div className={styles.desktopActions}>
          {isAuthenticated ? (
            <Link to="/dashboard" className={styles.loginBtn}>
              <P14B className={styles.actionText}>Dashboard</P14B>
            </Link>
          ) : (
            <Link to="/login" className={styles.loginBtn}>
              <P14B className={styles.actionText}>Log In</P14B>
            </Link>
          )}
          <Link to="/apply" className={styles.registerBtn}>
            <P14B className={styles.actionText}>Register Your School</P14B>
          </Link>
        </div>

        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={mobileOpen}
          aria-controls={mobileMenuId}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          id={mobileMenuId}
          className={styles.mobileDrawer}
          role="region"
          aria-label="Mobile navigation"
        >
          <nav className={styles.mobileNavLinks}>
            <NavLink
              to="/"
              end
              onClick={handleHomeClick}
              className={({ isActive }) =>
                `${styles.mobileLink} ${isActive ? styles.mobileLinkActive : ""}`
              }
            >
              Home
            </NavLink>

            {SECTION_LINKS.map((item) => (
              <Link
                key={item.id}
                to={`/#${item.id}`}
                onClick={(e) => handleSectionClick(e, item.id)}
                className={styles.mobileLink}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.mobileActions}>
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={styles.mobileLoginBtn}
              >
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className={styles.mobileLoginBtn}
              >
                Log In
              </Link>
            )}
            <Link
              to="/apply"
              onClick={() => setMobileOpen(false)}
              className={styles.mobileRegisterBtn}
            >
              Register Your School
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default PublicNavbar;
