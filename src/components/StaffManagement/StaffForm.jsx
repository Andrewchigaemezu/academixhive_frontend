import { useState } from "react";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import PasswordInput from "../shared/PasswordInput";
import { formatStaffRoleLabel } from "../../api/staffApi";
import styles from "./StaffForm.module.css";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function StaffForm({
  mode = "create",
  allowedRoles = [],
  initialValues = null,
  isSubmitting = false,
  apiError = "",
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const isEditMode = mode === "edit";

  const [role, setRole] = useState(
    () => initialValues?.role || allowedRoles[0] || ""
  );
  const [fullName, setFullName] = useState(() => initialValues?.full_name || "");
  const [email, setEmail] = useState(() => initialValues?.email || "");
  const [phone, setPhone] = useState(() => initialValues?.phone || "");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  function validate() {
    const errors = {};

    const cleanName = fullName.trim();
    if (!cleanName) {
      errors.full_name = "Full name is required.";
    } else if (cleanName.length > 255) {
      errors.full_name = "Full name must not exceed 255 characters.";
    }

    const cleanPhone = phone.trim();
    if (cleanPhone.length > 30) {
      errors.phone = "Phone number must not exceed 30 characters.";
    }

    if (!isEditMode) {
      if (!role || !allowedRoles.includes(role)) {
        errors.role = "Please select an authorized staff role.";
      }

      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        errors.email = "Email address is required.";
      } else if (!EMAIL_PATTERN.test(cleanEmail) || cleanEmail.length > 255) {
        errors.email = "Enter a valid email address.";
      }

      if (!password) {
        errors.password = "Password is required.";
      } else if (password.length < 6) {
        errors.password = "Password must be at least 6 characters long.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (isSubmitting || !validate()) {
      return;
    }

    if (isEditMode) {
      await onSubmit({
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      return;
    }

    await onSubmit({
      role,
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
    });
  }

  const effectiveSubmitLabel =
    submitLabel || (isEditMode ? "Save Profile Changes" : "Provision Staff Account");

  return (
    <form className={styles.form} onSubmit={handleFormSubmit} noValidate>
      {apiError && <FormError variant="error" message={apiError} />}

      {!isEditMode && (
        <div className={styles.field}>
          <label htmlFor="staff-role-select" className={styles.label}>
            <P14B className={styles.labelText}>
              Staff Role
              <span className={styles.requiredMark} aria-hidden="true">
                *
              </span>
            </P14B>
          </label>
          <select
            id="staff-role-select"
            value={role}
            disabled={isSubmitting || allowedRoles.length <= 1}
            aria-invalid={Boolean(fieldErrors.role)}
            onChange={(event) => {
              setRole(event.target.value);
              setFieldErrors((prev) => ({ ...prev, role: "" }));
            }}
            className={`${styles.select} ${
              fieldErrors.role ? styles.selectError : ""
            }`}
          >
            {allowedRoles.map((optionRole) => (
              <option key={optionRole} value={optionRole}>
                {formatStaffRoleLabel(optionRole)}
              </option>
            ))}
          </select>
          <P12 className={styles.hintText}>
            Available roles are restricted by your authenticated role matrix.
          </P12>
          {fieldErrors.role && (
            <P12 role="alert" className={styles.errorText}>
              {fieldErrors.role}
            </P12>
          )}
        </div>
      )}

      <div className={styles.grid}>
        <Input
          id={isEditMode ? "edit-staff-full-name" : "add-staff-full-name"}
          label="Full Name"
          required
          value={fullName}
          disabled={isSubmitting}
          placeholder="e.g. Amina Bello"
          error={fieldErrors.full_name}
          onChange={(event) => {
            setFullName(event.target.value);
            setFieldErrors((prev) => ({ ...prev, full_name: "" }));
          }}
        />

        <Input
          id={isEditMode ? "edit-staff-phone" : "add-staff-phone"}
          label="Phone Number"
          type="tel"
          value={phone}
          disabled={isSubmitting}
          placeholder="Optional, e.g. +2348012345678"
          hint="Optional contact number (max 30 characters)."
          error={fieldErrors.phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setFieldErrors((prev) => ({ ...prev, phone: "" }));
          }}
        />
      </div>

      {!isEditMode && (
        <div className={styles.grid}>
          <Input
            id="add-staff-email"
            label="Email Address"
            type="email"
            required
            value={email}
            disabled={isSubmitting}
            placeholder="staff@school.edu.ng"
            error={fieldErrors.email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldErrors((prev) => ({ ...prev, email: "" }));
            }}
          />

          <PasswordInput
            id="add-staff-password"
            label="Initial Password"
            required
            value={password}
            disabled={isSubmitting}
            placeholder="Minimum 6 characters"
            hint="Minimum 6 characters."
            error={fieldErrors.password}
            onChange={(event) => {
              setPassword(event.target.value);
              setFieldErrors((prev) => ({ ...prev, password: "" }));
            }}
          />
        </div>
      )}

      <div className={styles.actions}>
        {typeof onCancel === "function" && (
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className={styles.actionBtn}
          >
            <P12B className={styles.btnText}>Cancel</P12B>
          </Button>
        )}

        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          loadingText={isEditMode ? "Saving..." : "Creating Account..."}
          className={styles.actionBtn}
        >
          {effectiveSubmitLabel}
        </Button>
      </div>
    </form>
  );
}

export default StaffForm;
