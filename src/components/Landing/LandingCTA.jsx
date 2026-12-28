import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { selectIsAuthenticated } from "../../features/auth/authSlice";
import { H2B } from "../../utilities/H2";
import { P12B } from "../../utilities/P12";
import P16 from "../../utilities/P16";
import styles from "./LandingCTA.module.css";

function LandingCTA() {
  const isAuthenticated = useSelector(selectIsAuthenticated);

  return (
    <section className={styles.section} aria-labelledby="landing-cta-heading">
      <div className={styles.inner}>
        <div className={styles.card}>
          <div className={styles.copyCol}>
            <div className={styles.copy}>
              <P12B className={styles.eyebrow}>Get Started With AcademixHive</P12B>
              <H2B id="landing-cta-heading" className={styles.heading}>
                Ready to Bring Your School Operations Together?
              </H2B>
              <P16 className={styles.description}>
                Submit your school application for a dedicated multi-tenant workspace,
                or sign in to your school portal to manage sessions, classes,
                students, teachers, and results.
              </P16>
            </div>

            <div className={styles.actions}>
              <Link to="/apply" className={styles.primaryBtn}>
                <span>Register Your School</span>
                <span aria-hidden="true">→</span>
              </Link>

              {isAuthenticated ? (
                <Link to="/dashboard" className={styles.secondaryBtn}>
                  Go to Dashboard
                </Link>
              ) : (
                <Link to="/login" className={styles.secondaryBtn}>
                  Log In
                </Link>
              )}
            </div>
          </div>

          <div className={styles.mediaCol}>
            <img
              src="/images/landing/cta-dashboard-mockup.webp"
              alt="AcademixHive school dashboard interface displayed on an open laptop"
              width={917}
              height={626}
              loading="lazy"
              decoding="async"
              className={styles.mockupImage}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default LandingCTA;
