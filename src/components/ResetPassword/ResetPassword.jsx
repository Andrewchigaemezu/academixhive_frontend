import { Link } from "react-router-dom";
import AuthShell from "../shared/AuthShell";
import ResetPasswordForm from "./ResetPasswordForm";
import styles from "./ResetPassword.module.css";

function ResetPassword({ initialEmail = "", initialCode = "" }) {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email, recovery verification code, and a new password."
      asideHeadline="Complete Account Recovery Securely"
      asideDescription="Once verified, your new password takes effect immediately and clears any temporary password flags."
      footer={
        <>
          <Link to="/forgot-password" className={styles.footerLink}>
            Request a new code
          </Link>
          <Link to="/login" className={styles.footerLink}>
            Back to sign in
          </Link>
        </>
      }
    >
      <ResetPasswordForm
        initialEmail={initialEmail}
        initialCode={initialCode}
      />
    </AuthShell>
  );
}

export default ResetPassword;
