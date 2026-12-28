import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  clearAuthState,
  selectCurrentUser,
  selectMustChangePassword,
} from "../../features/auth/authSlice";
import P14 from "../../utilities/P14";
import AuthShell from "../shared/AuthShell";
import ChangePasswordForm from "./ChangePasswordForm";
import styles from "./ChangePassword.module.css";

function ChangePassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const mustChangePassword = useSelector(selectMustChangePassword);

  function handleSignOut() {
    dispatch(clearAuthState());
    navigate("/login", { replace: true });
  }

  return (
    <AuthShell
      eyebrow="Account Security"
      title="Change your password"
      subtitle={
        currentUser?.email
          ? `Signed in as ${currentUser.email}. Choose a new password to secure your account.`
          : "Choose a new password to keep your AcademixHive account secure."
      }
      asideHeadline="Mandatory Credential Protection"
      asideDescription="Accounts provisioned with a temporary password must set a private password before accessing school workflows."
      footer={
        <>
          {mustChangePassword ? (
            <P14 className={styles.footerText}>
              Protected routes remain locked until updated.
            </P14>
          ) : (
            <Link to="/dashboard" className={styles.footerLink}>
              Back to dashboard
            </Link>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className={styles.signOutButton}
          >
            Sign out
          </button>
        </>
      }
    >
      <ChangePasswordForm />
    </AuthShell>
  );
}

export default ChangePassword;
