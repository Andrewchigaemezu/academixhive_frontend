import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { selectIsAuthenticated } from "../../features/auth/authSlice";
import { H1B } from "../../utilities/H1";
import P12 from "../../utilities/P12";
import P16 from "../../utilities/P16";
import styles from "./HeroSection.module.css";

function HeroSection() {
  const isAuthenticated = useSelector(selectIsAuthenticated);

  return (
    <section id="top" className={styles.hero} aria-labelledby="landing-hero-title">
      <img
        src="/images/landing/hero-academixhive.webp"
        alt="Teacher guiding secondary school students over an open notebook inside a sunlit classroom"
        width={1344}
        height={756}
        fetchPriority="high"
        decoding="async"
        className={styles.heroBgImage}
      />
      <div className={styles.scrim} aria-hidden="true" />

      <div className={styles.inner}>
        <div className={styles.copyCol}>
          <H1B id="landing-hero-title" className={styles.headline}>
            Bring Every Part of Your School Together.
          </H1B>

          <P16 className={styles.subheadline}>
            Organize your school&apos;s academic operations, coordinate student and
            teacher workflows, administer CA and examination scores, and manage
            result computation and publication from one structured platform.
          </P16>

          <div className={styles.ctaGroup}>
            <Link to="/apply" className={styles.primaryCta}>
              <span>Register Your School</span>
              <span aria-hidden="true">→</span>
            </Link>

            {isAuthenticated ? (
              <Link to="/dashboard" className={styles.secondaryCta}>
                Go to Dashboard
              </Link>
            ) : (
              <Link to="/login" className={styles.secondaryCta}>
                Log In
              </Link>
            )}
          </div>

          <ul className={styles.highlightStrip} aria-label="Core platform pillars">
            <li className={styles.highlightItem}>
              <P12 className={styles.highlightText}>
                Multi-tenant school workspaces
              </P12>
            </li>
            <li className={styles.highlightItem}>
              <P12 className={styles.highlightText}>
                Role-scoped staff &amp; teacher portals
              </P12>
            </li>
            <li className={styles.highlightItem}>
              <P12 className={styles.highlightText}>
                Audited CA/Exam &amp; result lifecycle
              </P12>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
