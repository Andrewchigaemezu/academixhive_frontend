import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { clearAuthError, selectAuth } from "../../features/auth/authSlice";
import { resetPassword } from "../../features/auth/authThunks";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import PasswordInput from "../shared/PasswordInput";
import styles from "./ResetPassword.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_SUCCESS_FEEDBACK = {
  type: "success",
  title: "Password Reset Complete",
  message:
    "Your password has been reset successfully. You can now log in with your new password.",
};

function ResetPasswordForm({ initialEmail = "", noticeMessage = "" }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { resetPasswordLoading, error } = useSelector(selectAuth);

  const {
    register,
    handleSubmit,
    resetField,
    setValue,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm({
    defaultValues: {
      email: initialEmail,
      code: "",
      new_password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    if (initialEmail && !dirtyFields.email) {
      setValue("email", initialEmail);
    }
  }, [initialEmail, dirtyFields.email, setValue]);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const isBusy = resetPasswordLoading || isSubmitting;

  async function onSubmit(values) {
    if (resetPasswordLoading) {
      return;
    }

    dispatch(clearAuthError());

    try {
      await dispatch(
        resetPassword({
          email: values.email.trim(),
          code: values.code.trim(),
          new_password: values.new_password,
        })
      );
      resetField("new_password");
      resetField("confirm_password");
      navigate("/login", {
        replace: true,
        state: {
          feedback: RESET_SUCCESS_FEEDBACK,
        },
      });
    } catch {
      resetField("new_password");
      resetField("confirm_password");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormError message={error?.message} />

      {!error?.message && noticeMessage && (
        <FormError
          variant="success"
          title="Check Your Email"
          message={noticeMessage}
        />
      )}

      <Input
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="name@school.edu"
        required
        disabled={isBusy}
        error={errors.email?.message}
        {...register("email", {
          validate: (value) => {
            const trimmed = value.trim();
            if (!trimmed) {
              return "Email address is required.";
            }
            if (!EMAIL_PATTERN.test(trimmed)) {
              return "Enter a valid email address.";
            }
            return true;
          },
        })}
      />

      <Input
        label="Verification Code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="Enter the verification code sent to your email"
        hint="Enter the recovery code sent to your email address (expires after 15 minutes)."
        required
        disabled={isBusy}
        error={errors.code?.message}
        {...register("code", {
          validate: (value) => {
            if (!value.trim()) {
              return "Verification code is required.";
            }
            if (/[\r\n]/.test(value)) {
              return "Verification code must not contain line breaks.";
            }
            return true;
          },
        })}
      />

      <PasswordInput
        label="New Password"
        autoComplete="new-password"
        placeholder="Minimum 6 characters"
        required
        disabled={isBusy}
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
        disabled={isBusy}
        error={errors.confirm_password?.message}
        {...register("confirm_password", {
          required: "Please confirm your new password.",
          validate: (value, formValues) =>
            value === formValues.new_password || "Passwords do not match.",
        })}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={isBusy}
        loadingText="Resetting password..."
      >
        Reset Password
      </Button>
    </form>
  );
}

export default ResetPasswordForm;
