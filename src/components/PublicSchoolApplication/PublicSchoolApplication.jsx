import { useState } from "react";
import { Link } from "react-router-dom";
import { H2B } from "../../utilities/H2";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import ApplicationConfirmation from "./ApplicationConfirmation";
import ApplicationForm from "./ApplicationForm";
import styles from "./PublicSchoolApplication.module.css";

function PublicSchoolApplication() {
  const [submittedApplication, setSubmittedApplication] = useState(null);

  return (
    <section
      className={styles.page}
      aria-label="School registration application"
    >
      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.eyebrowPill}>
            <P12B className={styles.eyebrowText}>School Onboarding Portal</P12B>
          </span>
          <H2B className={styles.title}>
            {submittedApplication
              ? "Application Received"
              : "Register Your School on AcademixHive"}
          </H2B>
          <P14 className={styles.subtitle}>
            {submittedApplication
              ? "Review your submission confirmation and application reference details below."
              : "Complete the three verification steps below in order to submit your school registration application for platform review."}
          </P14>
        </header>

        <div className={styles.card}>
          {submittedApplication ? (
            <ApplicationConfirmation
              application={submittedApplication}
              onReset={() => setSubmittedApplication(null)}
            />
          ) : (
            <ApplicationForm onSuccess={(app) => setSubmittedApplication(app)} />
          )}

          <footer className={styles.footer}>
            <P12 className={styles.footerText}>
              Already have an AcademixHive account?
            </P12>
            <Link to="/login" className={styles.footerLink}>
              Sign in instead
            </Link>
          </footer>
        </div>
      </div>
    </section >
  );
}

export default PublicSchoolApplication;
