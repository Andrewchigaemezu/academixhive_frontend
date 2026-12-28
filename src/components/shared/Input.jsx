import { forwardRef, useId } from "react";
import P12 from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import styles from "./Input.module.css";

const Input = forwardRef(function Input(
  {
    id,
    label,
    error,
    hint,
    type = "text",
    className = "",
    required = false,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={`${styles.field} ${className}`}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          <P14B className={styles.labelText}>
            {label}
            {required && (
              <span className={styles.requiredMark} aria-hidden="true">
                *
              </span>
            )}
          </P14B>
        </label>
      )}

      <input
        ref={ref}
        id={inputId}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${styles.input} ${error ? styles.inputError : ""}`}
        {...props}
      />

      {hint && !error && (
        <P12 id={hintId} className={styles.hintText}>
          {hint}
        </P12>
      )}

      {error && (
        <P12 id={errorId} role="alert" className={styles.errorText}>
          {error}
        </P12>
      )}
    </div>
  );
});

export default Input;
