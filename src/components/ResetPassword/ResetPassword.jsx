import { Link } from "react-router-dom";
import AuthShell from "../shared/AuthShell";
import ResetPasswordForm from "./ResetPasswordForm";
import styles from "./ResetPassword.module.css";

function ResetPassword({ initialEmail = "", noticeMessage = "" }) {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the verification code received by email along with your email address and new password."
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
        noticeMessage={noticeMessage}
      />
    </AuthShell>
  );
}

export default ResetPassword;
