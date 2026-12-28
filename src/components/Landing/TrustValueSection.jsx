import { H2B } from "../../utilities/H2";
import P12B from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./TrustValueSection.module.css";

const VALUE_PILLARS = [
  {
    code: "01",
    title: "Less Fragmented Administration",
    description:
      "Replace disconnected spreadsheets and ad-hoc folders with one coordinated school workspace shared across principals, ICT administrators, and teachers.",
  },
  {
    code: "02",
    title: "Structured Academic Records",
    description:
      "Keep academic sessions, terms, classes, subject offerings, student enrollments, and historical computation snapshots consistently organized.",
  },
  {
    code: "03",
    title: "Coordinated Academic Processes",
    description:
      "Connect form-teacher and subject-teacher assignments directly to score entry windows, edit histories, and class-level term computation.",
  },
  {
    code: "04",
    title: "Clearer Result Administration",
    description:
      "Govern CA and examination weights, grading scales, publication approvals, score locks, and student public access blocks with strict role accountability.",
  },
];

function TrustValueSection() {
  return (
    <section className={styles.section} aria-labelledby="trust-value-heading">
      <div className={styles.inner}>
        <div className={styles.introRow}>
          <div className={styles.introLeft}>
            <P12B className={styles.eyebrow}>Why Organized Operations Matter</P12B>
            <H2B id="trust-value-heading" className={styles.heading}>
              Built for Orderly Academic Governance, Not Patchwork Spreadsheets
            </H2B>
          </div>
          <P14 className={styles.introRight}>
            Every academic term relies on accurate coordination between leadership,
            records officers, and classroom teachers. AcademixHive structures
            each stage so schools spend less time chasing files and more time
            supporting learning.
          </P14>
        </div>

        <div className={styles.grid}>
          {VALUE_PILLARS.map((item) => (
            <article key={item.code} className={styles.card}>
              <span className={styles.codeBadge}>{item.code}</span>
              <P14B className={styles.cardTitle}>{item.title}</P14B>
              <P14 className={styles.cardBody}>{item.description}</P14>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TrustValueSection;
