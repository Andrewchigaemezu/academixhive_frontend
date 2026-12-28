import { useState } from "react";
import { useForm } from "react-hook-form";
import { normalizeApiError } from "../../api/apiClient";
import {
  sendApplicantVerificationCode,
  submitSchoolApplication,
} from "../../api/schoolRegistrationsApi";
import { H4B } from "../../utilities/H4";
import P12 from "../../utilities/P12";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./ApplicationForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ApplicationForm({ onSuccess }) {
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [codeMessage, setCodeMessage] = useState("");
  const [codeError, setCodeError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      school_name: "",
      school_email: "",
      school_phone: "",
      school_address: "",
      applicant_name: "",
      applicant_email: "",
      applicant_phone: "",
      verification_code: "",
      access_code: "",
    },
  });

  async function handleSendCode() {
    setCodeMessage("");
    setCodeError("");
    setSubmitError("");

    const isEmailValid = await trigger("applicant_email");
    if (!isEmailValid) {
      return;
    }

    const email = getValues("applicant_email").trim();
    setIsSendingCode(true);

    try {
      await sendApplicantVerificationCode({ applicant_email: email });
      setCodeMessage(
        `Verification code sent to ${email}. Enter the code below within 15 minutes.`
      );
    } catch (error) {
      const normalized = normalizeApiError(error);
      setCodeError(
        normalized.message ||
          "Unable to dispatch verification code. Please try again."
      );
    } finally {
      setIsSendingCode(false);
    }
  }

  async function onSubmit(values) {
    if (isSubmitting) {
      return;
    }

    setSubmitError("");
    setCodeError("");

    try {
      const result = await submitSchoolApplication({
        school_name: values.school_name.trim(),
        school_email: values.school_email.trim(),
        school_phone: values.school_phone.trim(),
        school_address: values.school_address.trim(),
        applicant_name: values.applicant_name.trim(),
        applicant_email: values.applicant_email.trim(),
        applicant_phone: values.applicant_phone.trim(),
        verification_code: values.verification_code.trim(),
        access_code: values.access_code.trim(),
      });

      if (typeof onSuccess === "function") {
        onSuccess(result);
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      setSubmitError(
        normalized.message ||
          "Unable to submit your school application. Please review your details and try again."
      );
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <FormError message={submitError} title="Application submission failed" />

      <div className={styles.sectionBlock}>
        <div className={styles.sectionHeading}>
          <H4B className={styles.sectionTitle}>1. School Information</H4B>
          <P12 className={styles.sectionSubtitle}>
            Provide your institution’s official contact details.
          </P12>
        </div>

        <Input
          label="Proposed School Name"
          placeholder="e.g. Greenfield High School"
          required
          disabled={isSubmitting}
          error={errors.school_name?.message}
          {...register("school_name", {
            required: "School name is required.",
            maxLength: {
              value: 255,
              message: "School name cannot exceed 255 characters.",
            },
            validate: (v) =>
              v.trim().length > 0 || "School name cannot be blank.",
          })}
        />

        <div className={styles.twoCol}>
          <Input
            label="Official School Email"
            type="email"
            placeholder="admin@school.edu"
            required
            disabled={isSubmitting}
            error={errors.school_email?.message}
            {...register("school_email", {
              required: "School email is required.",
              maxLength: {
                value: 255,
                message: "School email cannot exceed 255 characters.",
              },
              pattern: {
                value: EMAIL_PATTERN,
                message: "Enter a valid school email address.",
              },
            })}
          />

          <Input
            label="School Phone Number"
            type="tel"
            placeholder="+2348000000000"
            required
            disabled={isSubmitting}
            error={errors.school_phone?.message}
            {...register("school_phone", {
              required: "School phone number is required.",
              maxLength: {
                value: 30,
                message: "Phone number cannot exceed 30 characters.",
              },
              validate: (v) =>
                v.trim().length > 0 || "School phone cannot be blank.",
            })}
          />
        </div>

        <Input
          label="Physical School Address"
          placeholder="Street address, city, and state"
          required
          disabled={isSubmitting}
          error={errors.school_address?.message}
          {...register("school_address", {
            required: "School address is required.",
            maxLength: {
              value: 255,
              message: "School address cannot exceed 255 characters.",
            },
            validate: (v) =>
              v.trim().length > 0 || "School address cannot be blank.",
          })}
        />
      </div>

      <div className={styles.sectionBlock}>
        <div className={styles.sectionHeading}>
          <H4B className={styles.sectionTitle}>2. Applicant & Verification</H4B>
          <P12 className={styles.sectionSubtitle}>
            Verify the primary contact / proposed Principal email before submitting.
          </P12>
        </div>

        <div className={styles.twoCol}>
          <Input
            label="Applicant Full Name"
            placeholder="Full name"
            required
            disabled={isSubmitting}
            error={errors.applicant_name?.message}
            {...register("applicant_name", {
              required: "Applicant full name is required.",
              maxLength: {
                value: 255,
                message: "Applicant name cannot exceed 255 characters.",
              },
              validate: (v) =>
                v.trim().length > 0 || "Applicant name cannot be blank.",
            })}
          />

          <Input
            label="Applicant Phone Number"
            type="tel"
            placeholder="+2348000000000"
            required
            disabled={isSubmitting}
            error={errors.applicant_phone?.message}
            {...register("applicant_phone", {
              required: "Applicant phone number is required.",
              maxLength: {
                value: 30,
                message: "Phone number cannot exceed 30 characters.",
              },
              validate: (v) =>
                v.trim().length > 0 || "Applicant phone cannot be blank.",
            })}
          />
        </div>

        <div className={styles.verifyRow}>
          <div className={styles.verifyInputWrap}>
            <Input
              label="Applicant Email Address"
              type="email"
              placeholder="applicant@school.edu"
              required
              disabled={isSubmitting}
              error={errors.applicant_email?.message}
              {...register("applicant_email", {
                required: "Applicant email is required.",
                maxLength: {
                  value: 255,
                  message: "Applicant email cannot exceed 255 characters.",
                },
                pattern: {
                  value: EMAIL_PATTERN,
                  message: "Enter a valid applicant email address.",
                },
              })}
            />
          </div>

          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            isLoading={isSendingCode}
            loadingText="Sending..."
            onClick={handleSendCode}
            className={styles.sendCodeBtn}
          >
            Send Verification Code
          </Button>
        </div>

        {codeError && <FormError message={codeError} />}
        {codeMessage && <FormError variant="success" message={codeMessage} />}

        <div className={styles.twoCol}>
          <Input
            label="Email Verification Code"
            type="text"
            inputMode="numeric"
            placeholder="Enter 4–12 digit code"
            required
            disabled={isSubmitting}
            error={errors.verification_code?.message}
            {...register("verification_code", {
              required: "Verification code is required.",
              pattern: {
                value: /^\d{4,12}$/,
                message: "Verification code must be 4 to 12 digits.",
              },
            })}
          />

          <Input
            label="Access Code (Optional)"
            type="text"
            placeholder="ACADEMIXHIVE-XXXX-..."
            hint="Leave blank unless issued a Super Admin access code."
            disabled={isSubmitting}
            error={errors.access_code?.message}
            {...register("access_code")}
          />
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={isSubmitting}
        loadingText="Submitting Application..."
      >
        Submit School Application
      </Button>
    </form>
  );
}

export default ApplicationForm;
