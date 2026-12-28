import { forwardRef, useId, useState } from "react";
import P12 from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import styles from "./PasswordInput.module.css";

const PasswordInput = forwardRef(function PasswordInput(
  {
    id,
    label,
    error,
    hint,
    className = "",
    required = false,
    ...props
  },
  ref
) {
  const [isVisible, setIsVisible] = useState(false);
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

      <div className={styles.inputWrapper}>
        <input
          ref={ref}
          id={inputId}
          type={isVisible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`${styles.input} ${error ? styles.inputError : ""}`}
          {...props}
        />

        <button
          type="button"
          className={styles.toggleButton}
          onClick={() => setIsVisible((prev) => !prev)}
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
        >
          {isVisible ? (
            <svg
              className={styles.eyeIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg
              className={styles.eyeIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>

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

export default PasswordInput;
