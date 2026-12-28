import { H2B } from "../../utilities/H2";
import { H3B } from "../../utilities/H3";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./FeatureSection.module.css";

const VISUAL_FEATURES = [
  {
    badge: "Academic Structure",
    title: "Organized Academic Administration",
    description:
      "Establish a clean institutional calendar and curriculum structure before the term begins. Manage academic sessions, sequential terms, Primary/JS/SS class arms, school subjects, and term-specific class subject offerings without overlapping records.",
    points: [
      "Create and activate one authoritative session and term at a time",
      "Organize level and arm hierarchies tailored to your school",
      "Control exact subject offerings and display order per class and term",
    ],
    imageSrc: "/images/landing/academic-management.webp",
    imageAlt:
      "School administrator reviewing an organized paper academic schedule binder at a tidy desk",
    reverse: false,
  },
  {
    badge: "People & Placements",
    title: "Student and Teacher Management",
    description:
      "Keep student records and instructional accountability aligned throughout every academic session. Register students directly into enrollments and term placements, manage transfers across classes, provision staff accounts, and assign teaching portfolios cleanly.",
    points: [
      "Scoped Principal, ICT Admin, and Teacher staff management",
      "Form Teacher and Subject Teacher assignments per class and term",
      "Full student lifecycle support including transfers and active/inactive states",
    ],
    imageSrc: "/images/landing/student-management.webp",
    imageAlt:
      "School records administrator organizing student folders in a bright modern administration office",
    reverse: true,
  },
  {
    badge: "Assessment Control",
    title: "Structured Assessment Management",
    description:
      "Give assigned teachers a guided CA and Exam score sheet backed by real validation, audit trails, and administrative entry controls. Administrators can suspend score entry globally or per class and term whenever assessment windows close.",
    points: [
      "Single and bulk CA/Exam score entry enforced against school weight caps",
      "Automatic score-entry edit audit trail tracking changes and actors",
      "Psychomotor skill catalog with structured 1–4 student ratings",
    ],
    imageSrc: "/images/landing/assessment-results.webp",
    imageAlt:
      "Teacher reviewing student assessment notebooks beside a laptop in a sunlit school staffroom",
    reverse: false,
  },
];

const CORE_RESULT_FEATURES = [
  {
    tag: "Computation Engine",
    title: "Reliable Result Computation",
    description:
      "Configure CA and Exam weight distributions totaling 100 (with automatic 40/60 system defaults) and custom 0–100 grading bands. Every computation runs atomically, handles missing subject scores explicitly, and preserves immutable grading-scale and weight snapshots per versioned run.",
  },
  {
    tag: "Governance & Locks",
    title: "Result Publication & Access Control",
    description:
      "Keep computation, publication, unpublishing, and score-unlocking cleanly separated. Publish verified runs for external access, unpublish without reopening raw scores, unlock with an optional reason to permit recomputation, and block or restore public access for individual student term results.",
  },
  {
    tag: "Verification & Reports",
    title: "Master Sheets, Broadsheets & Scratch-Card Checking",
    description:
      "Inspect authoritative Master Sheets and tabular Broadsheets inside the school with XLSX and CSV exports. Issue single-use scratch-card PINs so students and parents can verify published, unblocked results and download official PDF report cards.",
  },
];

function FeatureSection() {
  return (
    <section
      id="features"
      className={styles.section}
      aria-labelledby="features-heading"
    >
      <div className={styles.inner}>
        <div className={styles.headerBlock}>
          <P12B className={styles.eyebrow}>Feature Highlights</P12B>
          <H2B id="features-heading" className={styles.heading}>
            Designed Around Real School Administration Workflows
          </H2B>
          <P14 className={styles.subheading}>
            Every workflow inside AcademixHive reflects strict tenant boundaries,
            explicit permissions, and verifiable academic state transitions.
          </P14>
        </div>

        <div className={styles.rowsStack}>
          {VISUAL_FEATURES.map((item) => (
            <article
              key={item.title}
              className={`${styles.featureRow} ${
                item.reverse ? styles.featureRowReverse : ""
              }`}
            >
              <div className={styles.mediaPane}>
                <img
                  src={item.imageSrc}
                  alt={item.imageAlt}
                  width={1344}
                  height={756}
                  loading="lazy"
                  decoding="async"
                  className={styles.featureImage}
                />
              </div>

              <div className={styles.textPane}>
                <span className={styles.featureBadge}>
                  <P12B className={styles.featureBadgeText}>{item.badge}</P12B>
                </span>
                <H3B className={styles.featureTitle}>{item.title}</H3B>
                <P14 className={styles.featureBody}>{item.description}</P14>
                <ul className={styles.bulletList}>
                  {item.points.map((pt) => (
                    <li key={pt} className={styles.bulletItem}>
                      <P14 className={styles.bulletText}>{pt}</P14>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div className={styles.secondaryGrid}>
          {CORE_RESULT_FEATURES.map((card) => (
            <article key={card.title} className={styles.secondaryCard}>
              <span className={styles.secondaryTag}>
                <P12B className={styles.secondaryTagText}>{card.tag}</P12B>
              </span>
              <P14B className={styles.secondaryTitle}>{card.title}</P14B>
              <P14 className={styles.secondaryBody}>{card.description}</P14>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeatureSection;
