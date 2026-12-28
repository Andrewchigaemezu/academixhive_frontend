import { Link } from "react-router-dom";
import P14 from "../../utilities/P14";
import AuthShell from "../shared/AuthShell";
import LoginForm from "./LoginForm";
import styles from "./Login.module.css";

function Login() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with your school or administrative credentials to continue."
      asideHeadline="Academic Administration Built on Clarity and Accountability"
      asideDescription="Access school records, academic sessions, assessment workflows, and verified result management through your assigned role."
      footer={
        <>
          <P14 className={styles.footerText}>Need help accessing your account?</P14>
          <Link to="/forgot-password" className={styles.footerLink}>
            Forgot password?
          </Link>
          <P14 className={styles.footerText}>Want to onboard a new school?</P14>
          <Link to="/apply" className={styles.footerLink}>
            Apply to register your school
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}

export default Login;
