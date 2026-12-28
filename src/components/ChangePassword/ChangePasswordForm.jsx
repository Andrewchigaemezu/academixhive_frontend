import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { clearAuthError, selectAuth } from "../../features/auth/authSlice";
import { changePassword } from "../../features/auth/authThunks";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import PasswordInput from "../shared/PasswordInput";
import styles from "./ChangePassword.module.css";

function ChangePasswordForm() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { changePasswordLoading, error, mustChangePassword } =
    useSelector(selectAuth);
  const [successMessage, setSuccessMessage] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!successMessage) {
      return undefined;
    }

    const timer = setTimeout(() => {
      navigate("/dashboard", { replace: true });
    }, 900);

    return () => {
      clearTimeout(timer);
    };
  }, [successMessage, navigate]);

  async function onSubmit(values) {
    dispatch(clearAuthError());
    setSuccessMessage("");

    try {
      const data = await dispatch(
        changePassword({
          current_password: values.current_password,
          new_password: values.new_password,
        })
      );
      reset();
      setSuccessMessage(
        data?.message || "Password changed successfully. Redirecting to your workspace..."
      );
    } catch {
      reset({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {mustChangePassword && (
        <FormError
          variant="warning"
          title="Action Required"
          message="Your account requires a password update before you can access protected AcademixHive pages."
        />
      )}

      <FormError message={error?.message} />

      <FormError
        variant="success"
        title="Password Updated"
        message={successMessage}
      />

      <PasswordInput
        label="Current Password"
        autoComplete="current-password"
        placeholder="Enter your current password"
        required
        disabled={changePasswordLoading || Boolean(successMessage)}
        error={errors.current_password?.message}
        {...register("current_password", {
          required: "Current password is required.",
        })}
      />

      <PasswordInput
        label="New Password"
        autoComplete="new-password"
        placeholder="Minimum 6 characters"
        hint="Must be at least 6 characters and different from your current password."
        required
        disabled={changePasswordLoading || Boolean(successMessage)}
        error={errors.new_password?.message}
        {...register("new_password", {
          required: "New password is required.",
          minLength: {
            value: 6,
            message: "Password must be at least 6 characters long.",
          },
          validate: (value, formValues) =>
            value !== formValues.current_password ||
            "New password cannot be the same as the current password.",
        })}
      />

      <PasswordInput
        label="Confirm New Password"
        autoComplete="new-password"
        placeholder="Re-enter your new password"
        required
        disabled={changePasswordLoading || Boolean(successMessage)}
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
        disabled={Boolean(successMessage)}
        isLoading={changePasswordLoading}
        loadingText="Updating password..."
      >
        Update Password
      </Button>
    </form>
  );
}

export default ChangePasswordForm;
