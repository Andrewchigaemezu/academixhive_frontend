import { Link } from "react-router-dom";
import { H2B } from "../../utilities/H2";
import { H3B } from "../../utilities/H3";
import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import P14 from "../../utilities/P14";
import styles from "./AuthShell.module.css";

function AuthShell({
  title,
  subtitle,
  eyebrow = "AcademixHive Account Portal",
  asideHeadline = "Structured Academic Operations for Modern Schools",
  asideDescription = "Manage student records, academic terms, score entry, and verified result computation from one unified multi-tenant workspace.",
  children,
  footer = null,
}) {
  return (
    <div className={styles.pageShell}>
      <aside className={styles.brandPanel} aria-label="AcademixHive platform introduction">
        <div className={styles.brandPanelInner}>
          <Link to="/" className={styles.brandLink} aria-label="AcademixHive home">
            <span className={styles.brandBadge}>AH</span>
            <div className={styles.brandWordmarkGroup}>
              <H4B className={styles.brandWordmark}>AcademixHive</H4B>
              <P12 className={styles.brandTagline}>School Management Platform</P12>
            </div>
          </Link>

          <div className={styles.heroBlock}>
            <span className={styles.accentRule} aria-hidden="true" />
            <H2B className={styles.heroTitle}>{asideHeadline}</H2B>
            <P14 className={styles.heroDescription}>{asideDescription}</P14>
          </div>
        </div>
      </aside>

      <main className={styles.formColumn}>
        <div className={styles.mobileBrandBar}>
          <Link to="/" className={styles.mobileBrandLink} aria-label="AcademixHive home">
            <span className={styles.mobileBrandBadge}>AH</span>
            <H4B className={styles.mobileBrandText}>AcademixHive</H4B>
          </Link>
        </div>

        <section className={styles.card}>
          <header className={styles.cardHeader}>
            <P12 className={styles.eyebrow}>{eyebrow}</P12>
            <H3B className={styles.cardTitle}>{title}</H3B>
            {subtitle && <P14 className={styles.cardSubtitle}>{subtitle}</P14>}
          </header>

          <div className={styles.cardBody}>{children}</div>

          {footer && <footer className={styles.cardFooter}>{footer}</footer>}
        </section>
      </main>
    </div>
  );
}

export default AuthShell;
