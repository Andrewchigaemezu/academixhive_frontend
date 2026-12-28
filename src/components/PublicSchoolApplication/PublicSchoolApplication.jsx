import { useState } from "react";
import { Link } from "react-router-dom";
import P14 from "../../utilities/P14";
import AuthShell from "../shared/AuthShell";
import ApplicationConfirmation from "./ApplicationConfirmation";
import ApplicationForm from "./ApplicationForm";
import styles from "./PublicSchoolApplication.module.css";

function PublicSchoolApplication() {
  const [submittedApplication, setSubmittedApplication] = useState(null);

  return (
    <AuthShell
      eyebrow="School Onboarding Portal"
      title={
        submittedApplication
          ? "Application Received"
          : "Apply to Join AcademixHive"
      }
      subtitle={
        submittedApplication
          ? "Review your submission confirmation and reference details."
          : "Submit your institution details and verify the applicant email for platform review."
      }
      asideHeadline="Bring Your School Operations Onto AcademixHive"
      asideDescription="Verified schools receive a dedicated multi-tenant workspace, role-scoped staff administration, and structured result management upon platform approval."
      footer={
        <>
          <P14 className={styles.footerText}>Already have an AcademixHive account?</P14>
          <Link to="/login" className={styles.footerLink}>
            Sign in instead
          </Link>
        </>
      }
    >
      {submittedApplication ? (
        <ApplicationConfirmation
          application={submittedApplication}
          onReset={() => setSubmittedApplication(null)}
        />
      ) : (
        <ApplicationForm onSuccess={(app) => setSubmittedApplication(app)} />
      )}
    </AuthShell>
  );
}

export default PublicSchoolApplication;
