import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { clearAuthError, selectAuth } from "../../features/auth/authSlice";
import { resetPassword } from "../../features/auth/authThunks";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import PasswordInput from "../shared/PasswordInput";
import styles from "./ResetPassword.module.css";

function ResetPasswordForm({ initialEmail = "", initialCode = "" }) {
  const dispatch = useDispatch();
  const { resetPasswordLoading, error } = useSelector(selectAuth);
  const [successMessage, setSuccessMessage] = useState("");

  const {
    register,
    handleSubmit,
    resetField,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: initialEmail,
      code: initialCode,
      new_password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    if (initialEmail) {
      setValue("email", initialEmail);
    }
    if (initialCode) {
      setValue("code", initialCode);
    }
  }, [initialEmail, initialCode, setValue]);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  async function onSubmit(values) {
    dispatch(clearAuthError());
    setSuccessMessage("");

    try {
      const data = await dispatch(
        resetPassword({
          email: values.email.trim(),
          code: values.code.trim(),
          new_password: values.new_password,
        })
      );
      resetField("new_password");
      resetField("confirm_password");
      setSuccessMessage(data?.message || "Password reset successfully.");
    } catch {
      resetField("new_password");
      resetField("confirm_password");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormError message={error?.message} />

      <FormError
        variant="success"
        title="Password Reset Complete"
        message={successMessage}
      />

      <Input
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="name@school.edu"
        required
        disabled={resetPasswordLoading || Boolean(successMessage)}
        error={errors.email?.message}
        {...register("email", {
          required: "Email address is required.",
          pattern: {
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: "Enter a valid email address.",
          },
        })}
      />

      <Input
        label="Verification Code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="Enter the 6-digit code from your email"
        hint="Codes expire after 15 minutes and allow up to 5 attempts."
        required
        disabled={resetPasswordLoading || Boolean(successMessage)}
        error={errors.code?.message}
        {...register("code", {
          required: "Verification code is required.",
          validate: (value) =>
            value.trim().length > 0 || "Verification code is required.",
        })}
      />

      <PasswordInput
        label="New Password"
        autoComplete="new-password"
        placeholder="Minimum 6 characters"
        required
        disabled={resetPasswordLoading || Boolean(successMessage)}
        error={errors.new_password?.message}
        {...register("new_password", {
          required: "New password is required.",
          minLength: {
            value: 6,
            message: "Password must be at least 6 characters long.",
          },
        })}
      />

      <PasswordInput
        label="Confirm New Password"
        autoComplete="new-password"
        placeholder="Re-enter your new password"
        required
        disabled={resetPasswordLoading || Boolean(successMessage)}
        error={errors.confirm_password?.message}
        {...register("confirm_password", {
          required: "Please confirm your new password.",
          validate: (value, formValues) =>
            value === formValues.new_password || "Passwords do not match.",
        })}
      />

      {successMessage ? (
        <Link to="/login" className={styles.primaryActionLink}>
          Continue to Sign In
        </Link>
      ) : (
        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={resetPasswordLoading}
          loadingText="Resetting password..."
        >
          Reset Password
        </Button>
      )}
    </form>
  );
}

export default ResetPasswordForm;
