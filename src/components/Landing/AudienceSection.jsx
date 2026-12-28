import { H2B } from "../../utilities/H2";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./AudienceSection.module.css";

const ROLE_GROUPS = [
  {
    role: "School Owners & Management",
    summary:
      "Apply to onboard your school into an isolated tenant workspace, track school readiness, and maintain clear institutional oversight over academic governance.",
  },
  {
    role: "Principals & School Administrators",
    summary:
      "Manage academic sessions and terms, review score entry histories, compute and publish class results, inspect Master Sheets and Broadsheets, and oversee public result access controls.",
  },
  {
    role: "ICT Administrators",
    summary:
      "Provision staff accounts, configure classes, subjects, student placements and transfers, manage score-entry suspensions, generate scratch-card PINs, and administer computation runs.",
  },
  {
    role: "Teachers",
    summary:
      "View your assigned classes and subjects in My Assignments, enter single or bulk CA/Exam scores and psychomotor ratings before locks, and inspect published results for assigned classes.",
  },
];

function AudienceSection() {
  return (
    <section
      id="who-it-serves"
      className={styles.section}
      aria-labelledby="who-it-serves-heading"
    >
      <div className={styles.inner}>
        <div className={styles.topSplit}>
          <div className={styles.copyCol}>
            <P12B className={styles.eyebrow}>Who AcademixHive Serves</P12B>
            <H2B id="who-it-serves-heading" className={styles.heading}>
              Clear Workspaces Built Around Every School Role
            </H2B>
            <P14 className={styles.subheading}>
              Permissions follow real school responsibilities—keeping sensitive
              configuration, computation, and publication actions protected while
              giving each staff member a focused workspace.
            </P14>

            <div className={styles.rolesGrid}>
              {ROLE_GROUPS.map((group) => (
                <article key={group.role} className={styles.roleCard}>
                  <P14B className={styles.roleTitle}>{group.role}</P14B>
                  <P14 className={styles.roleSummary}>{group.summary}</P14>
                </article>
              ))}
            </div>
          </div>

          <div className={styles.visualCol}>
            <div className={styles.imageFrame}>
              <img
                src="/images/landing/teaching-learning.webp"
                alt="Teacher guiding four engaged secondary school students collaborating over notebooks in a bright classroom"
                width={1344}
                height={756}
                loading="lazy"
                decoding="async"
                className={styles.audienceImage}
              />
            </div>
            <div className={styles.captionBox}>
              <P12B className={styles.captionTitle}>
                Teaching &amp; Administration Connected
              </P12B>
              <P14 className={styles.captionText}>
                Teachers enter scores cleanly for assigned subjects while
                administrators govern term rules, computation runs, and report
                exports without stepping on one another&apos;s work.
              </P14>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AudienceSection;
