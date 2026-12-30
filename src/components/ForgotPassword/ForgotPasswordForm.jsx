import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { clearAuthError, selectAuth } from "../../features/auth/authSlice";
import { forgotPassword } from "../../features/auth/authThunks";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./ForgotPassword.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_RECOVERY_MESSAGE =
  "If an eligible account exists for this email address, a password-reset code has been sent.";

function ForgotPasswordForm() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { forgotPasswordLoading, error } = useSelector(selectAuth);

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
    if (forgotPasswordLoading) {
      return;
    }

    dispatch(clearAuthError());

    const normalizedEmail = values.email.trim();

    try {
      await dispatch(forgotPassword({ email: normalizedEmail }));
      navigate("/reset-password", {
        state: {
          email: normalizedEmail,
          noticeMessage: GENERIC_RECOVERY_MESSAGE,
        },
      });
    } catch {
      // Normalized error state is displayed via FormError.
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormError message={error?.message} />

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

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={forgotPasswordLoading}
        loadingText="Sending recovery code..."
      >
        Send Recovery Code
      </Button>
    </form>
  );
}

export default ForgotPasswordForm;
