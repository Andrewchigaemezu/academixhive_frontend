import { Link } from "react-router-dom";
import AuthShell from "../shared/AuthShell";
import ForgotPasswordForm from "./ForgotPasswordForm";
import styles from "./ForgotPassword.module.css";

function ForgotPassword() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email address to receive a recovery verification code."
      asideHeadline="Account Recovery Protected Against Enumeration"
      asideDescription="Verification codes are short-lived, single-use, and never exposed in response payloads or client logs."
      footer={
        <>
          <Link to="/login" className={styles.footerLink}>
            Back to sign in
          </Link>
          <Link to="/reset-password" className={styles.footerLink}>
            Already have a code?
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

export default ForgotPassword;
