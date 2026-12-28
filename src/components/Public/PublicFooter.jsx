import { useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { selectIsAuthenticated } from "../../features/auth/authSlice";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import { AcademixBrandMark } from "./PublicNavbar";
import styles from "./PublicFooter.module.css";

function PublicFooter() {
  const currentYear = new Date().getFullYear();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const location = useLocation();
  const isLandingRoute = location.pathname === "/";

  function handleSectionLink(event, id) {
    if (!isLandingRoute) {
      return;
    }
    event.preventDefault();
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
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.grid}>
          {/* Brand Column */}
          <div className={styles.brandCol}>
            <Link
              to="/"
              onClick={(e) => handleSectionLink(e, null)}
              className={styles.brand}
            >
              <AcademixBrandMark />
              <span className={styles.brandName}>AcademixHive</span>
            </Link>
            <P14 className={styles.brandDesc}>
              School management and academic administration built for
              structured sessions, student and teacher workflows, CA/Exam score
              management, result computation, and controlled publication.
            </P14>
          </div>

          {/* Navigation Column */}
          <div className={styles.linkCol}>
            <P12B className={styles.colHeading}>Platform</P12B>
            <ul className={styles.linkList}>
              <li>
                <Link
                  to="/"
                  onClick={(e) => handleSectionLink(e, null)}
                  className={styles.link}
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/#platform"
                  onClick={(e) => handleSectionLink(e, "platform")}
                  className={styles.link}
                >
                  Platform Overview
                </Link>
              </li>
              <li>
                <Link
                  to="/#features"
                  onClick={(e) => handleSectionLink(e, "features")}
                  className={styles.link}
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  to="/#how-it-works"
                  onClick={(e) => handleSectionLink(e, "how-it-works")}
                  className={styles.link}
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  to="/#who-it-serves"
                  onClick={(e) => handleSectionLink(e, "who-it-serves")}
                  className={styles.link}
                >
                  Who It Serves
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Onboarding Column */}
          <div className={styles.linkCol}>
            <P12B className={styles.colHeading}>School Access</P12B>
            <ul className={styles.linkList}>
              <li>
                <Link to="/apply" className={styles.link}>
                  Register Your School
                </Link>
              </li>
              <li>
                <Link to="/login" className={styles.link}>
                  Log In
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className={styles.link}>
                  Reset Password
                </Link>
              </li>
              {isAuthenticated && (
                <li>
                  <Link to="/dashboard" className={styles.link}>
                    Open Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Implemented Scope Column */}
          <div className={styles.linkCol}>
            <P12B className={styles.colHeading}>Core Capabilities</P12B>
            <ul className={styles.metaList}>
              <li className={styles.metaItem}>Academic Sessions &amp; Terms</li>
              <li className={styles.metaItem}>Student &amp; Staff Administration</li>
              <li className={styles.metaItem}>CA/Exam Score &amp; Grade Setup</li>
              <li className={styles.metaItem}>Computation Runs &amp; Access Control</li>
            </ul>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <P12 className={styles.copyright}>
            &copy; {currentYear} AcademixHive. All rights reserved.
          </P12>
          <P12 className={styles.bottomNote}>
            School Management &amp; Academic Administration Platform
          </P12>
        </div>
      </div>
    </footer>
  );
}

export default PublicFooter;
