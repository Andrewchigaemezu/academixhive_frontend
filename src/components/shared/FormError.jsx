import P14, { P14B } from "../../utilities/P14";
import styles from "./FormError.module.css";

function FormError({
  message,
  title,
  variant = "error",
  className = "",
}) {
  if (!message) {
    return null;
  }

  const variantClass =
    variant === "success"
      ? styles.success
      : variant === "warning"
        ? styles.warning
        : styles.error;

  return (
    <div
      role={variant === "success" ? "status" : "alert"}
      aria-live="polite"
      className={`${styles.banner} ${variantClass} ${className}`}
    >
      <div className={styles.content}>
        {title && <P14B className={styles.title}>{title}</P14B>}
        <P14 className={styles.message}>{message}</P14>
      </div>
    </div>
  );
}

export default FormError;
