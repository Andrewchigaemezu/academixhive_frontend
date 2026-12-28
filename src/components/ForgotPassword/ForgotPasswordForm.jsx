import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { clearAuthError, selectAuth } from "../../features/auth/authSlice";
import { forgotPassword } from "../../features/auth/authThunks";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./ForgotPassword.module.css";

function ForgotPasswordForm() {
  const dispatch = useDispatch();
  const { forgotPasswordLoading, error } = useSelector(selectAuth);
  const [successMessage, setSuccessMessage] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: "",
    },
  });

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  async function onSubmit(values) {
    dispatch(clearAuthError());
    setSuccessMessage("");

    const normalizedEmail = values.email.trim();

    try {
      const data = await dispatch(forgotPassword({ email: normalizedEmail }));
      setSubmittedEmail(normalizedEmail);
      setSuccessMessage(
        data?.message ||
          "If an account is associated with this email, a recovery code has been sent."
      );
    } catch {
      // Normalized error state is displayed via FormError.
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormError message={error?.message} />

      <FormError
        variant="success"
        title="Recovery Request Submitted"
        message={successMessage}
      />

      <Input
        label="Registered Email Address"
        type="email"
        autoComplete="email"
        placeholder="name@school.edu"
        hint="We will send a time-limited verification code if the account is active."
        required
        disabled={forgotPasswordLoading}
        error={errors.email?.message}
        {...register("email", {
          required: "Email address is required.",
          pattern: {
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: "Enter a valid email address.",
          },
        })}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={forgotPasswordLoading}
        loadingText="Sending recovery code..."
      >
        Send Recovery Code
      </Button>

      {successMessage && (
        <div className={styles.nextAction}>
          <Link
            to={`/reset-password?email=${encodeURIComponent(submittedEmail)}`}
            className={styles.nextActionLink}
          >
            Have your verification code? Reset password
          </Link>
        </div>
      )}
    </form>
  );
}

export default ForgotPasswordForm;
