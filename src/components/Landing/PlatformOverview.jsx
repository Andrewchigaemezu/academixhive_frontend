import { H2B } from "../../utilities/H2";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./PlatformOverview.module.css";

const PLATFORM_CAPABILITIES = [
  {
    title: "School Administration",
    detail:
      "Public school application onboarding, approval governance, and multi-tenant workspace isolation.",
  },
  {
    title: "Academic Sessions & Terms",
    detail:
      "Configure yearly academic sessions and sequential terms with controlled activation lifecycles.",
  },
  {
    title: "Classes, Subjects & Offerings",
    detail:
      "Organize Primary, JS, and SS class arms, subject catalogs, and ordered term subject offerings.",
  },
  {
    title: "Student Management",
    detail:
      "Manage student registrations, session enrollments, term placements, transfers, and lifecycle status.",
  },
  {
    title: "Staff & Teacher Assignments",
    detail:
      "Provision Principals, ICT Admins, and Teachers, and assign Form Teachers and Subject Teachers.",
  },
  {
    title: "CA/Exam Score Entry & Controls",
    detail:
      "Enter CA and examination scores with global or class-term suspensions and full score audit history.",
  },
  {
    title: "Result Configuration & Psychomotor",
    detail:
      "Customize CA/Exam weights totaling 100 (default 40/60), grading bands (0–100), and psychomotor skills.",
  },
  {
    title: "Result Computation Runs",
    detail:
      "Run atomic versioned computations that preserve immutable grading-scale and weight snapshots.",
  },
  {
    title: "Publication & Access Control",
    detail:
      "Publish, unpublish, or unlock active runs and manage per-student public result access blocks.",
  },
  {
    title: "Reports, Exports & Scratch Cards",
    detail:
      "Generate Master Sheets and Broadsheets (CSV/XLSX), manage scratch-card PINs, and support verified report cards.",
  },
];

function PlatformOverview() {
  return (
    <section
      id="platform"
      className={styles.section}
      aria-labelledby="platform-overview-heading"
    >
      <div className={styles.inner}>
        <div className={styles.heroSplit}>
          <div className={styles.headerBlock}>
            <P12B className={styles.eyebrow}>Integrated Academic Platform</P12B>
            <H2B id="platform-overview-heading" className={styles.heading}>
              One Connected System Across Every Academic Term
            </H2B>
            <P14 className={styles.subheading}>
              AcademixHive brings school setup, student administration, teacher
              assignments, assessment records, result computation, and reporting
              together inside a clear, role-based workspace.
            </P14>
          </div>

          <div className={styles.visualCard}>
            <img
              src="/images/landing/school-administration.webp"
              alt="School principal and academic administrators collaborating around planning binders and laptops in a bright meeting room"
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className={styles.overviewImage}
            />
          </div>
        </div>

        <div className={styles.capabilitiesGrid}>
          {PLATFORM_CAPABILITIES.map((cap, index) => (
            <article key={cap.title} className={styles.capCard}>
              <div className={styles.capHeader}>
                <span className={styles.capIndex}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <P14B className={styles.capTitle}>{cap.title}</P14B>
              </div>
              <P14 className={styles.capDetail}>{cap.detail}</P14>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PlatformOverview;
