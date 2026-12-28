import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { clearAuthError, selectAuth } from "../../features/auth/authSlice";
import { loginUser } from "../../features/auth/authThunks";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import PasswordInput from "../shared/PasswordInput";
import styles from "./Login.module.css";

function LoginForm() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loginLoading, error, schoolDeactivated } = useSelector(selectAuth);

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  async function onSubmit(values) {
    dispatch(clearAuthError());

    try {
      const result = await dispatch(
        loginUser({
          email: values.email.trim(),
          password: values.password,
        })
      );

      resetField("password");

      if (result?.user?.must_change_password) {
        navigate("/change-password", { replace: true });
        return;
      }

      const searchFrom = new URLSearchParams(location.search).get("from");
      const requestedPath = searchFrom || location.state?.from;
      const safeDestination =
        typeof requestedPath === "string" && requestedPath.startsWith("/dashboard")
          ? requestedPath
          : "/dashboard";

      navigate(safeDestination, { replace: true });
    } catch {
      resetField("password");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormError
        title={schoolDeactivated ? "School Access Suspended" : undefined}
        message={error?.message}
      />

      <Input
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="name@school.edu"
        required
        disabled={loginLoading}
        error={errors.email?.message}
        {...register("email", {
          required: "Email address is required.",
          pattern: {
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: "Enter a valid email address.",
          },
        })}
      />

      <PasswordInput
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        required
        disabled={loginLoading}
        error={errors.password?.message}
        {...register("password", {
          required: "Password is required.",
        })}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={loginLoading}
        loadingText="Signing in..."
      >
        Sign In to AcademixHive
      </Button>
    </form>
  );
}

export default LoginForm;
