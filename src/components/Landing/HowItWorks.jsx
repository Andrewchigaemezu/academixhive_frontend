import { H2B } from "../../utilities/H2";
import { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./HowItWorks.module.css";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Set Up Academic Structure",
    detail:
      "Define academic sessions, terms, class levels and arms, subjects, and active class subject offerings per term.",
  },
  {
    step: "02",
    title: "Manage Students, Staff & Assignments",
    detail:
      "Register students into session enrollments and term placements, onboard school staff, and assign form teachers and subject teachers.",
  },
  {
    step: "03",
    title: "Configure Assessment & Grading Rules",
    detail:
      "Customize CA and Exam weights (defaulting to 40/60 summing to 100), set grading bands (0–100), and define psychomotor skills.",
  },
  {
    step: "04",
    title: "Enter CA & Examination Scores",
    detail:
      "Assigned teachers enter single or bulk scores and psychomotor evaluations while administrators control global or class-term suspensions.",
  },
  {
    step: "05",
    title: "Compute Class Results",
    detail:
      "Run atomic class-term computations that snapshot weights and grading scales, record versioned totals and averages, and lock score edits.",
  },
  {
    step: "06",
    title: "Review & Publish Results",
    detail:
      "Inspect Master Sheets and Broadsheets, export CSV or XLSX files, publish computed runs, or unpublish and unlock for controlled corrections.",
  },
  {
    step: "07",
    title: "Manage Student Result Access",
    detail:
      "Control per-student public access blocks when needed and issue scratch-card PINs for verified report card checking and PDF download.",
  },
];

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className={styles.section}
      aria-labelledby="how-it-works-heading"
    >
      <div className={styles.inner}>
        <div className={styles.headerBlock}>
          <P12B className={styles.eyebrow}>How AcademixHive Works</P12B>
          <H2B id="how-it-works-heading" className={styles.heading}>
            From Term Setup to Verified Result Publication in Seven Clear Stages
          </H2B>
          <P14 className={styles.subheading}>
            Each operational step maps directly to role-authorized controls inside
            the platform, keeping scores, grading rules, and published runs
            consistent from start to finish.
          </P14>
        </div>

        <ol className={styles.stepsGrid}>
          {WORKFLOW_STEPS.map((item) => (
            <li key={item.step} className={styles.stepCard}>
              <div className={styles.stepTop}>
                <span className={styles.stepNumber}>{item.step}</span>
                <span className={styles.stepConnector} aria-hidden="true" />
              </div>
              <P14B className={styles.stepTitle}>{item.title}</P14B>
              <P14 className={styles.stepDetail}>{item.detail}</P14>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks;
