import styles from "./Button.module.css";

function Button({
  children,
  type = "button",
  variant = "primary",
  fullWidth = false,
  isLoading = false,
  loadingText = "Please wait...",
  disabled = false,
  className = "",
  ...props
}) {
  const variantClass =
    variant === "secondary"
      ? styles.secondary
      : variant === "ghost"
        ? styles.ghost
        : styles.primary;

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`${styles.button} ${variantClass} ${
        fullWidth ? styles.fullWidth : ""
      } ${className}`}
      aria-busy={isLoading}
      {...props}
    >
      {isLoading ? (
        <span className={styles.loadingContent}>
          <span className={styles.spinner} aria-hidden="true" />
          <span>{loadingText}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}

export default Button;
