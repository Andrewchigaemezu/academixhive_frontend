import { useState } from "react";
import { STUDENT_GENDER_OPTIONS } from "../../api/studentsApi";
import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./StudentForm.module.css";

function isIsoDateNotFuture(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, reason: "Use YYYY-MM-DD format." };
  }
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateStr) {
    return { valid: false, reason: "Enter a valid calendar date." };
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  if (dateStr > todayIso) {
    return { valid: false, reason: "Date of birth cannot be in the future." };
  }
  return { valid: true };
}

function StudentForm({
  mode = "create",
  initialValues = null,
  lockedPlacement = null,
  sessions = [],
  terms = [],
  classes = [],
  selectedSessionId = "",
  selectedTermId = "",
  selectedClassId = "",
  loadingPlacementOptions = false,
  isSubmitting = false,
  apiError = "",
  placementNotice = "",
  registrationNumberInputRef = null,
  onSessionChange,
  onTermChange,
  onClassChange,
  onSubmit,
  onCancel,
}) {
  const isEditMode = mode === "edit";

  const [registrationNumber, setRegistrationNumber] = useState(
    () => initialValues?.registration_number || ""
  );
  const [surname, setSurname] = useState(() => initialValues?.surname || "");
  const [firstName, setFirstName] = useState(() => initialValues?.first_name || "");
  const [otherName, setOtherName] = useState(() => initialValues?.other_name || "");
  const [gender, setGender] = useState(() => initialValues?.gender || "");
  const [dateOfBirth, setDateOfBirth] = useState(
    () => initialValues?.date_of_birth || ""
  );
  const [fieldErrors, setFieldErrors] = useState({});

  function validate() {
    const errors = {};

    if (!isEditMode) {
      const cleanReg = registrationNumber.trim();
      if (!cleanReg) {
        errors.registration_number = "Registration number is required.";
      } else if (cleanReg.length > 50) {
        errors.registration_number =
          "Registration number must not exceed 50 characters.";
      }

      if (lockedPlacement) {
        if (!Number(lockedPlacement.academicSessionId)) {
          errors.academic_session_id = "Academic session is required.";
        }
        if (!Number(lockedPlacement.academicTermId)) {
          errors.academic_term_id = "Academic term is required.";
        }
        if (!Number(lockedPlacement.schoolClassId)) {
          errors.school_class_id = "Class is required.";
        }
      } else {
        if (!selectedSessionId) {
          errors.academic_session_id = "Academic session is required.";
        }
        if (!selectedTermId) {
          errors.academic_term_id = "Academic term is required.";
        }
        if (!selectedClassId) {
          errors.school_class_id = "Class is required.";
        }
      }
    }

    const cleanSurname = surname.trim();
    if (!cleanSurname) {
      errors.surname = "Surname is required.";
    } else if (cleanSurname.length > 100) {
      errors.surname = "Surname must not exceed 100 characters.";
    }

    const cleanFirst = firstName.trim();
    if (!cleanFirst) {
      errors.first_name = "First name is required.";
    } else if (cleanFirst.length > 100) {
      errors.first_name = "First name must not exceed 100 characters.";
    }

    if (otherName.trim().length > 100) {
      errors.other_name = "Other name must not exceed 100 characters.";
    }

    const cleanGender = gender.trim();
    if (!cleanGender) {
      errors.gender = "Gender is required.";
    } else if (cleanGender.length > 20) {
      errors.gender = "Gender must not exceed 20 characters.";
    }

    const cleanDob = dateOfBirth.trim();
    if (!cleanDob) {
      errors.date_of_birth = "Date of birth is required.";
    } else {
      const dobCheck = isIsoDateNotFuture(cleanDob);
      if (!dobCheck.valid) {
        errors.date_of_birth = dobCheck.reason;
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
        surname: surname.trim(),
        first_name: firstName.trim(),
        other_name: otherName.trim(),
        gender: gender.trim(),
        date_of_birth: dateOfBirth.trim(),
      });
      return;
    }

    await onSubmit({
      registration_number: registrationNumber.trim(),
      surname: surname.trim(),
      first_name: firstName.trim(),
      other_name: otherName.trim(),
      gender: gender.trim(),
      date_of_birth: dateOfBirth.trim(),
      academic_session_id: Number(
        lockedPlacement ? lockedPlacement.academicSessionId : selectedSessionId
      ),
      academic_term_id: Number(
        lockedPlacement ? lockedPlacement.academicTermId : selectedTermId
      ),
      school_class_id: Number(
        lockedPlacement ? lockedPlacement.schoolClassId : selectedClassId
      ),
    });
  }

  const genderChoices =
    gender && !STUDENT_GENDER_OPTIONS.includes(gender)
      ? [gender, ...STUDENT_GENDER_OPTIONS]
      : STUDENT_GENDER_OPTIONS;

  return (
    <form className={styles.form} onSubmit={handleFormSubmit} noValidate>
      {apiError && <FormError variant="error" message={apiError} />}

      <section className={styles.section} aria-label="Student biodata">
        <div className={styles.sectionHeader}>
          <H4B className={styles.sectionTitle}>Student Biodata</H4B>
          <P12 className={styles.sectionSubtitle}>
            {isEditMode
              ? "Update permitted student identity fields only. Registration number and class placement cannot be edited here."
              : "Enter the student's identity details exactly as they should appear on records."}
          </P12>
        </div>

        <div className={styles.grid}>
          {!isEditMode && (
            <Input
              ref={registrationNumberInputRef}
              id="reg-number-input"
              label="Registration Number"
              required
              value={registrationNumber}
              disabled={isSubmitting}
              placeholder="e.g. ADM/2026/001"
              hint="Unique within the school (max 50 characters)."
              error={fieldErrors.registration_number}
              onChange={(e) => {
                setRegistrationNumber(e.target.value);
                setFieldErrors((p) => ({ ...p, registration_number: "" }));
              }}
            />
          )}

          <Input
            id={isEditMode ? "edit-surname-input" : "reg-surname-input"}
            label="Surname"
            required
            value={surname}
            disabled={isSubmitting}
            placeholder="e.g. Okafor"
            error={fieldErrors.surname}
            onChange={(e) => {
              setSurname(e.target.value);
              setFieldErrors((p) => ({ ...p, surname: "" }));
            }}
          />

          <Input
            id={isEditMode ? "edit-first-name-input" : "reg-first-name-input"}
            label="First Name"
            required
            value={firstName}
            disabled={isSubmitting}
            placeholder="e.g. Chinedu"
            error={fieldErrors.first_name}
            onChange={(e) => {
              setFirstName(e.target.value);
              setFieldErrors((p) => ({ ...p, first_name: "" }));
            }}
          />

          <Input
            id={isEditMode ? "edit-other-name-input" : "reg-other-name-input"}
            label="Other Name"
            value={otherName}
            disabled={isSubmitting}
            placeholder="Optional middle name"
            error={fieldErrors.other_name}
            onChange={(e) => {
              setOtherName(e.target.value);
              setFieldErrors((p) => ({ ...p, other_name: "" }));
            }}
          />

          <div className={styles.field}>
            <label
              htmlFor={isEditMode ? "edit-gender-select" : "reg-gender-select"}
              className={styles.label}
            >
              <P14B className={styles.labelText}>
                Gender
                <span className={styles.requiredMark} aria-hidden="true">
                  *
                </span>
              </P14B>
            </label>
            <select
              id={isEditMode ? "edit-gender-select" : "reg-gender-select"}
              value={gender}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.gender)}
              onChange={(e) => {
                setGender(e.target.value);
                setFieldErrors((p) => ({ ...p, gender: "" }));
              }}
              className={`${styles.select} ${
                fieldErrors.gender ? styles.inputError : ""
              }`}
            >
              <option value="">Select gender...</option>
              {genderChoices.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            {fieldErrors.gender && (
              <P12 role="alert" className={styles.errorText}>
                {fieldErrors.gender}
              </P12>
            )}
          </div>

          <Input
            id={isEditMode ? "edit-dob-input" : "reg-dob-input"}
            label="Date of Birth"
            type="date"
            required
            value={dateOfBirth}
            disabled={isSubmitting}
            error={fieldErrors.date_of_birth}
            onChange={(e) => {
              setDateOfBirth(e.target.value);
              setFieldErrors((p) => ({ ...p, date_of_birth: "" }));
            }}
          />
        </div>
      </section>

      {!isEditMode && (
        <section
          className={styles.section}
          aria-label="Initial academic placement"
        >
          <div className={styles.sectionHeader}>
            <div className={styles.sectionHeaderRow}>
              <H4B className={styles.sectionTitle}>
                Initial Academic Placement
              </H4B>
              {lockedPlacement && (
                <span className={styles.fixedBadge}>
                  <P12 className={styles.fixedBadgeText}>
                    Fixed by Assignment
                  </P12>
                </span>
              )}
            </div>
            <P12 className={styles.sectionSubtitle}>
              {lockedPlacement
                ? "Academic session, term, and class are locked to your selected Form Teacher assignment and cannot be modified."
                : placementNotice ||
                  "The registration endpoint atomically creates enrollment and the student's initial term placement."}
            </P12>
          </div>

          {lockedPlacement ? (
            <dl
              className={styles.lockedGrid}
              aria-label="Fixed assignment placement context"
            >
              <div className={styles.lockedItem}>
                <dt>
                  <P12 className={styles.lockedLabel}>Academic Session</P12>
                </dt>
                <dd>
                  <P14B className={styles.lockedValue}>
                    {lockedPlacement.sessionLabel || "—"}
                  </P14B>
                </dd>
              </div>
              <div className={styles.lockedItem}>
                <dt>
                  <P12 className={styles.lockedLabel}>Academic Term</P12>
                </dt>
                <dd>
                  <P14B className={styles.lockedValue}>
                    {lockedPlacement.termLabel || "—"}
                  </P14B>
                </dd>
              </div>
              <div className={styles.lockedItem}>
                <dt>
                  <P12 className={styles.lockedLabel}>Class &amp; Arm</P12>
                </dt>
                <dd>
                  <P14B className={styles.lockedValue}>
                    {lockedPlacement.classLabel || "—"}
                  </P14B>
                </dd>
              </div>
            </dl>
          ) : (
            <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="reg-session-select" className={styles.label}>
                <P14B className={styles.labelText}>
                  Academic Session
                  <span className={styles.requiredMark} aria-hidden="true">
                    *
                  </span>
                </P14B>
              </label>
              <select
                id="reg-session-select"
                value={selectedSessionId}
                disabled={isSubmitting || sessions.length === 0}
                aria-invalid={Boolean(fieldErrors.academic_session_id)}
                onChange={(e) => {
                  setFieldErrors((p) => ({
                    ...p,
                    academic_session_id: "",
                    academic_term_id: "",
                    school_class_id: "",
                  }));
                  onSessionChange(e.target.value);
                }}
                className={`${styles.select} ${
                  fieldErrors.academic_session_id ? styles.inputError : ""
                }`}
              >
                <option value="">Select session...</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
              {fieldErrors.academic_session_id && (
                <P12 role="alert" className={styles.errorText}>
                  {fieldErrors.academic_session_id}
                </P12>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="reg-term-select" className={styles.label}>
                <P14B className={styles.labelText}>
                  Academic Term
                  <span className={styles.requiredMark} aria-hidden="true">
                    *
                  </span>
                </P14B>
              </label>
              <select
                id="reg-term-select"
                value={selectedTermId}
                disabled={
                  isSubmitting ||
                  loadingPlacementOptions ||
                  !selectedSessionId ||
                  terms.length === 0
                }
                aria-invalid={Boolean(fieldErrors.academic_term_id)}
                onChange={(e) => {
                  setFieldErrors((p) => ({
                    ...p,
                    academic_term_id: "",
                    school_class_id: "",
                  }));
                  onTermChange(e.target.value);
                }}
                className={`${styles.select} ${
                  fieldErrors.academic_term_id ? styles.inputError : ""
                }`}
              >
                <option value="">
                  {!selectedSessionId
                    ? "Select session first"
                    : loadingPlacementOptions
                      ? "Loading terms..."
                      : terms.length === 0
                        ? "No terms in selected session"
                        : "Select term..."}
                </option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.term_number !== undefined && t.term_number !== null
                      ? `Term ${t.term_number} — ${t.name}`
                      : t.name}
                    {t.is_active ? " (Active)" : ""}
                  </option>
                ))}
              </select>
              {fieldErrors.academic_term_id && (
                <P12 role="alert" className={styles.errorText}>
                  {fieldErrors.academic_term_id}
                </P12>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="reg-class-select" className={styles.label}>
                <P14B className={styles.labelText}>
                  Class & Arm
                  <span className={styles.requiredMark} aria-hidden="true">
                    *
                  </span>
                </P14B>
              </label>
              <select
                id="reg-class-select"
                value={selectedClassId}
                disabled={
                  isSubmitting ||
                  loadingPlacementOptions ||
                  !selectedTermId ||
                  classes.length === 0
                }
                aria-invalid={Boolean(fieldErrors.school_class_id)}
                onChange={(e) => {
                  setFieldErrors((p) => ({ ...p, school_class_id: "" }));
                  onClassChange(e.target.value);
                }}
                className={`${styles.select} ${
                  fieldErrors.school_class_id ? styles.inputError : ""
                }`}
              >
                <option value="">
                  {!selectedTermId
                    ? "Select term first"
                    : loadingPlacementOptions
                      ? "Loading classes..."
                      : classes.length === 0
                        ? "No classes in selected session"
                        : "Select class..."}
                </option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || `${c.level || ""} ${c.arm || ""}`.trim()}
                  </option>
                ))}
              </select>
              {fieldErrors.school_class_id && (
                <P12 role="alert" className={styles.errorText}>
                  {fieldErrors.school_class_id}
                </P12>
              )}
            </div>
          </div>
          )}

          <div className={styles.photoNotice}>
            <P14B className={styles.photoTitle}>Passport Photograph</P14B>
            <P12 className={styles.photoCopy}>
              Passport photo upload is omitted because no file storage upload
              endpoint is currently configured on the backend.
            </P12>
          </div>
        </section>
      )}

      <div className={styles.actions}>
        {typeof onCancel === "function" && (
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className={styles.btn}
          >
            Cancel
          </Button>
        )}

        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          loadingText={isEditMode ? "Saving Changes..." : "Registering..."}
          className={styles.btn}
        >
          {isEditMode ? "Save Biodata Changes" : "Register Student"}
        </Button>
      </div>
    </form>
  );
}

export default StudentForm;
