import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { normalizeApiError } from "../../api/apiClient";
import {
  canonicalizeAccessCode,
  createEmailVerificationSession,
  deriveStageProgress,
  isAccessCodeInvalidBackendError,
  isVerificationExpiryBackendError,
  isVerificationSessionExpired,
  normalizeEmailInput,
  sendApplicantVerificationCode,
  submitSchoolApplication,
  validatePublicAccessCode,
  verifyApplicantEmail,
} from "../../api/schoolRegistrationsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import Button from "../shared/Button";
import FormError from "../shared/FormError";
import Input from "../shared/Input";
import styles from "./ApplicationForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ApplicationForm({ onSuccess }) {
  const [accessCodeValue, setAccessCodeValue] = useState("");
  const [applicantEmailValue, setApplicantEmailValue] = useState("");
  const [verifiedAccessCode, setVerifiedAccessCode] = useState(null);
  const [accessCodeError, setAccessCodeError] = useState("");
  const [accessCodeMessage, setAccessCodeMessage] = useState("");
  const [isVerifyingAccessCode, setIsVerifyingAccessCode] = useState(false);

  const [codeDispatch, setCodeDispatch] = useState(null);
  const [emailVerification, setEmailVerification] = useState(null);
  const [emailError, setEmailError] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const [submitError, setSubmitError] = useState("");

  const verifyCodeRef = useRef(false);
  const sendOtpRef = useRef(false);
  const verifyOtpRef = useRef(false);
  const submitRef = useRef(false);
  const abortControllerRef = useRef(null);

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      access_code: "",
      applicant_email: "",
      verification_code: "",
      school_name: "",
      school_email: "",
      school_phone: "",
      school_address: "",
      applicant_name: "",
      applicant_phone: "",
    },
  });

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const progress = deriveStageProgress({
    accessCodeInput: accessCodeValue,
    verifiedAccessCode,
    applicantEmailInput: applicantEmailValue,
    emailVerification,
  });

  const { isStage1Complete, isStage2Complete, stages } = progress;
  const isBusy =
    isVerifyingAccessCode || isSendingOtp || isVerifyingOtp || isSubmitting;

  function beginRequestController() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    return controller;
  }

  function handleAccessCodeInputChange(event) {
    const nextRaw = event.target.value;
    setAccessCodeValue(nextRaw);
    const nextCanonical = canonicalizeAccessCode(nextRaw);
    if (verifiedAccessCode && nextCanonical !== verifiedAccessCode.code) {
      setVerifiedAccessCode(null);
      setAccessCodeMessage("");
      setCodeDispatch(null);
      setEmailVerification(null);
      setEmailMessage("");
      setEmailError("");
      setSubmitError("");
      setValue("verification_code", "");
      clearErrors(["verification_code", "applicant_email"]);
    } else if (accessCodeError) {
      setAccessCodeError("");
    }
  }

  function handleApplicantEmailInputChange(event) {
    const nextRaw = event.target.value;
    setApplicantEmailValue(nextRaw);
    const nextEmail = normalizeEmailInput(nextRaw);
    const hasEmailState = Boolean(codeDispatch || emailVerification);
    const matchesDispatched =
      codeDispatch && codeDispatch.sentToEmail === nextEmail;
    const matchesVerified =
      emailVerification && emailVerification.applicantEmail === nextEmail;

    if (hasEmailState && !matchesDispatched && !matchesVerified) {
      setCodeDispatch(null);
      setEmailVerification(null);
      setEmailMessage("");
      setEmailError("");
      setSubmitError("");
      setValue("verification_code", "");
      clearErrors("verification_code");
    } else if (emailError) {
      setEmailError("");
    }
  }

  async function handleVerifyAccessCode() {
    if (isBusy || verifyCodeRef.current) {
      return;
    }

    setAccessCodeError("");
    setAccessCodeMessage("");
    setSubmitError("");

    const isCodeFieldValid = await trigger("access_code");
    if (!isCodeFieldValid) {
      return;
    }

    const rawCode = getValues("access_code");
    const canonicalCode = canonicalizeAccessCode(rawCode);
    verifyCodeRef.current = true;
    setIsVerifyingAccessCode(true);

    const controller = beginRequestController();

    try {
      const result = await validatePublicAccessCode(
        { access_code: rawCode.trim() },
        { signal: controller.signal }
      );

      setVerifiedAccessCode({
        code: canonicalCode,
        status: result?.status || "ACTIVE",
        expiresAt: result?.expires_at || null,
      });
      setAccessCodeMessage(
        "Access code verified. Proceed to verify the principal email address."
      );
      setCodeDispatch(null);
      setEmailVerification(null);
      setEmailMessage("");
      setEmailError("");
      setValue("verification_code", "");
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        setVerifiedAccessCode(null);
        setCodeDispatch(null);
        setEmailVerification(null);
        setAccessCodeError(
          normalized.message ||
          "Invalid or ineligible access code. Check the code and try again."
        );
      }
    } finally {
      verifyCodeRef.current = false;
      setIsVerifyingAccessCode(false);
    }
  }

  async function handleSendOtp() {
    if (isBusy || sendOtpRef.current || !isStage1Complete) {
      return;
    }

    setEmailError("");
    setEmailMessage("");
    setSubmitError("");

    const isEmailValid = await trigger("applicant_email");
    if (!isEmailValid) {
      return;
    }

    const normalizedEmail = normalizeEmailInput(getValues("applicant_email"));
    const accessCode = verifiedAccessCode.code;

    sendOtpRef.current = true;
    setIsSendingOtp(true);

    const controller = beginRequestController();

    try {
      await sendApplicantVerificationCode(
        {
          applicant_email: normalizedEmail,
          access_code: accessCode,
        },
        { signal: controller.signal }
      );

      setCodeDispatch({
        sentToEmail: normalizedEmail,
        boundAccessCode: accessCode,
      });
      setEmailVerification(null);
      setValue("verification_code", "");
      setEmailMessage(
        `Verification code sent to ${normalizedEmail}. Enter the code below to verify ownership.`
      );
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        const msg =
          normalized.message ||
          "Unable to send verification code. Please check the email address and try again.";
        if (isAccessCodeInvalidBackendError(msg)) {
          setVerifiedAccessCode(null);
          setCodeDispatch(null);
          setEmailVerification(null);
          setAccessCodeMessage("");
          setAccessCodeError(msg);
        } else {
          setEmailError(msg);
        }
      }
    } finally {
      sendOtpRef.current = false;
      setIsSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    if (isBusy || verifyOtpRef.current || !isStage1Complete) {
      return;
    }

    setEmailError("");
    setSubmitError("");

    const isEmailValid = await trigger("applicant_email");
    const isCodeValid = await trigger("verification_code");
    if (!isEmailValid || !isCodeValid) {
      return;
    }

    const normalizedEmail = normalizeEmailInput(getValues("applicant_email"));
    const otpValue = getValues("verification_code").trim();
    const accessCode = verifiedAccessCode.code;

    verifyOtpRef.current = true;
    setIsVerifyingOtp(true);

    const controller = beginRequestController();

    try {
      const result = await verifyApplicantEmail(
        {
          applicant_email: normalizedEmail,
          access_code: accessCode,
          verification_code: otpValue,
        },
        { signal: controller.signal }
      );

      setEmailVerification(
        createEmailVerificationSession({
          applicantEmail: result?.applicant_email || normalizedEmail,
          accessCode,
          verificationToken: result?.verification_token || "",
          expiresInSeconds: result?.expires_in_seconds,
        })
      );
      setEmailError("");
      setEmailMessage(
        `Principal email ${result?.applicant_email || normalizedEmail} verified. Complete your school registration details below.`
      );
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        const msg =
          normalized.message ||
          "Invalid or expired verification code. Request a new code if needed.";
        setEmailVerification(null);
        if (isAccessCodeInvalidBackendError(msg)) {
          setVerifiedAccessCode(null);
          setCodeDispatch(null);
          setAccessCodeMessage("");
          setAccessCodeError(msg);
        } else {
          setEmailMessage("");
          setEmailError(msg);
        }
      }
    } finally {
      verifyOtpRef.current = false;
      setIsVerifyingOtp(false);
    }
  }

  async function onSubmit(values) {
    if (isBusy || submitRef.current) {
      return;
    }

    if (!isStage1Complete) {
      setAccessCodeError("Verify a valid school access code before continuing.");
      return;
    }

    if (
      !emailVerification ||
      isVerificationSessionExpired(emailVerification) ||
      !isStage2Complete
    ) {
      setEmailVerification(null);
      setCodeDispatch(null);
      setEmailMessage("");
      setEmailError(
        "Your principal email verification session has expired or changed. Please verify the principal email again."
      );
      return;
    }

    setSubmitError("");
    submitRef.current = true;

    const controller = beginRequestController();

    try {
      const result = await submitSchoolApplication(
        {
          school_name: values.school_name.trim(),
          school_email: values.school_email.trim(),
          school_phone: values.school_phone.trim(),
          school_address: values.school_address.trim(),
          applicant_name: values.applicant_name.trim(),
          applicant_email: emailVerification.applicantEmail,
          applicant_phone: values.applicant_phone.trim(),
          verification_token: emailVerification.verificationToken,
          access_code: verifiedAccessCode.code,
        },
        { signal: controller.signal }
      );

      if (typeof onSuccess === "function") {
        onSuccess(result);
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (!normalized.isCanceled) {
        const msg =
          normalized.message ||
          "Unable to submit your school application. Please review your details and try again.";

        if (isVerificationExpiryBackendError(msg)) {
          setEmailVerification(null);
          setCodeDispatch(null);
          setEmailMessage("");
          setEmailError(msg);
          setValue("verification_code", "");
        } else if (isAccessCodeInvalidBackendError(msg)) {
          setVerifiedAccessCode(null);
          setEmailVerification(null);
          setCodeDispatch(null);
          setAccessCodeMessage("");
          setAccessCodeError(msg);
          setValue("verification_code", "");
        } else {
          setSubmitError(msg);
        }
      }
    } finally {
      submitRef.current = false;
    }
  }

  const normalizedEmailNow = normalizeEmailInput(applicantEmailValue);
  const hasSentCodeForCurrentEmail = Boolean(
    codeDispatch &&
    isStage1Complete &&
    codeDispatch.sentToEmail === normalizedEmailNow &&
    codeDispatch.boundAccessCode === verifiedAccessCode?.code
  );

  return (
    <form
      className={styles.form}
      onSubmit={(event) => handleSubmit(onSubmit)(event)}
      noValidate
    >
      <nav aria-label="Registration progress" className={styles.stepperNav}>
        <ol className={styles.stepperList}>
          {stages.map((stage) => {
            const stepClass =
              stage.status === "completed"
                ? styles.stepCompleted
                : stage.status === "active"
                  ? styles.stepActive
                  : styles.stepLocked;
            const statusLabel =
              stage.status === "completed"
                ? "Completed"
                : stage.status === "active"
                  ? "Current Step"
                  : "Locked";

            return (
              <li
                key={stage.key}
                className={`${styles.stepItem} ${stepClass}`}
                aria-current={stage.status === "active" ? "step" : undefined}
              >
                <div className={styles.stepTop}>
                  <span className={styles.stepBadge} aria-hidden="true">
                    <P12B className={styles.stepBadgeText}>
                      {stage.status === "completed" ? "✓" : stage.number}
                    </P12B>
                  </span>
                  <span className={styles.stepStatusPill}>
                    <P12B className={styles.stepStatusText}>{statusLabel}</P12B>
                  </span>
                </div>
                <div className={styles.stepBody}>
                  <P14 className={styles.stepTitle}>{stage.title}</P14>
                  <P12 className={styles.stepDescription}>
                    {stage.description}
                  </P12>
                </div>
              </li>
        );
          })}
      </ol>
    </nav>

            {/* STAGE 1: SCHOOL ACCESS CODE VERIFICATION */ }
  <section
    aria-label="Stage 1: School Access Code Verification"
    className={`${styles.stageCard} ${isStage1Complete ? styles.stageCardCompleted : styles.stageCardActive
      }`}
  >
    <div className={styles.stageHeader}>
      <div className={styles.stageHeadingGroup}>
        <P12B className={styles.stageEyebrow}>
          Stage 1 of 3 · Required First
        </P12B>
        <H4B className={styles.sectionTitle}>
          School Access Code Verification
        </H4B>
        <P12 className={styles.sectionSubtitle}>
          Enter the single-use AcademixHive access code issued for your
          school registration.
        </P12>
      </div>
      {isStage1Complete && (
        <span className={styles.verifiedBadge}>
          <P12B className={styles.verifiedBadgeText}>Verified</P12B>
        </span>
      )}
    </div>

    <div className={styles.actionRow}>
      <div className={styles.growInput}>
        <Input
          label="School Access Code"
          placeholder="e.g. ACADEMIXHIVE-375821ABCD"
          required
          disabled={isBusy}
          error={errors.access_code?.message}
          hint={
            isStage1Complete
              ? "Editing this code will reset email verification and require re-verification."
              : "Single-use code issued by your AcademixHive Super Admin."
          }
          {...register("access_code", {
            required: "School access code is required.",
            validate: (v) =>
              v.trim().length > 0 || "School access code cannot be blank.",
            onChange: handleAccessCodeInputChange,
          })}
        />
      </div>

      <Button
        type="button"
        variant={isStage1Complete ? "secondary" : "primary"}
        disabled={isBusy}
        isLoading={isVerifyingAccessCode}
        loadingText="Verifying..."
        onClick={handleVerifyAccessCode}
        className={styles.inlineActionBtn}
      >
        {isStage1Complete ? "Re-verify Code" : "Verify Access Code"}
      </Button>
    </div>

    {accessCodeError && <FormError message={accessCodeError} />}
    {isStage1Complete && accessCodeMessage && (
      <FormError variant="success" message={accessCodeMessage} />
    )}
  </section>

  {/* STAGE 2: PRINCIPAL EMAIL VERIFICATION */ }
  {
    isStage1Complete && (
      <section
        aria-label="Stage 2: Principal Email Verification"
        className={`${styles.stageCard} ${isStage2Complete ? styles.stageCardCompleted : styles.stageCardActive
          }`}
      >
        <div className={styles.stageHeader}>
          <div className={styles.stageHeadingGroup}>
            <P12B className={styles.stageEyebrow}>
              Stage 2 of 3 · Bound to Access Code
            </P12B>
            <H4B className={styles.sectionTitle}>
              Principal Email Verification
            </H4B>
            <P12 className={styles.sectionSubtitle}>
              Enter the principal’s email address, request a verification code,
              and confirm ownership before entering school details.
            </P12>
          </div>
          {isStage2Complete && (
            <span className={styles.verifiedBadge}>
              <P12B className={styles.verifiedBadgeText}>Email Verified</P12B>
            </span>
          )}
        </div>

        <div className={styles.actionRow}>
          <div className={styles.growInput}>
            <Input
              label="Principal Email Address"
              type="email"
              placeholder="principal@school.edu"
              required
              disabled={isBusy}
              error={errors.applicant_email?.message}
              hint={
                isStage2Complete
                  ? "Changing this email requires verifying a new verification code."
                  : "Official email address where credentials will be sent after approval."
              }
              {...register("applicant_email", {
                required: "Principal email address is required.",
                maxLength: {
                  value: 255,
                  message: "Principal email cannot exceed 255 characters.",
                },
                pattern: {
                  value: EMAIL_PATTERN,
                  message: "Enter a valid principal email address.",
                },
                onChange: handleApplicantEmailInputChange,
              })}
            />
          </div>

          <Button
            type="button"
            variant={hasSentCodeForCurrentEmail ? "secondary" : "primary"}
            disabled={isBusy}
            isLoading={isSendingOtp}
            loadingText="Sending..."
            onClick={handleSendOtp}
            className={styles.inlineActionBtn}
          >
            {hasSentCodeForCurrentEmail
              ? "Resend Code"
              : "Send Verification Code"}
          </Button>
        </div>

        {hasSentCodeForCurrentEmail && !isStage2Complete && (
          <div className={styles.actionRow}>
            <div className={styles.growInput}>
              <Input
                label="Email Verification Code"
                type="text"
                inputMode="numeric"
                placeholder="Enter verification code"
                required
                disabled={isBusy}
                error={errors.verification_code?.message}
                hint="Enter the verification code sent to the principal email above."
                {...register("verification_code", {
                  required: "Email verification code is required.",
                  pattern: {
                    value: /^\d{4,12}$/,
                    message: "Verification code must be 4 to 12 digits.",
                  },
                })}
              />
            </div>

            <Button
              type="button"
              variant="primary"
              disabled={isBusy}
              isLoading={isVerifyingOtp}
              loadingText="Verifying..."
              onClick={handleVerifyOtp}
              className={styles.inlineActionBtn}
            >
              Verify Email
            </Button>
          </div>
        )}

        {emailError && <FormError message={emailError} />}
        {emailMessage && <FormError variant="success" message={emailMessage} />}
      </section>
    )
  }

  {/* STAGE 3: SCHOOL REGISTRATION DETAILS */ }
  {
    isStage1Complete && isStage2Complete && (
      <section
        aria-label="Stage 3: School Registration Details"
        className={`${styles.stageCard} ${styles.stageCardActive}`}
      >
        <div className={styles.stageHeader}>
          <div className={styles.stageHeadingGroup}>
            <P12B className={styles.stageEyebrow}>
              Stage 3 of 3 · Institutional &amp; Principal Details
            </P12B>
            <H4B className={styles.sectionTitle}>
              School Registration Details
            </H4B>
            <P12 className={styles.sectionSubtitle}>
              Complete your institution and principal contact details to submit
              your application for Super Admin review.
            </P12>
          </div>
        </div>

        <FormError message={submitError} title="Application submission failed" />

        <div className={styles.fieldGroup}>
          <P12B className={styles.groupLabel}>Institution Information</P12B>

          <Input
            label="Proposed School Name"
            placeholder="e.g. Greenfield High School"
            required
            disabled={isBusy}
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
              disabled={isBusy}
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
              disabled={isBusy}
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
            disabled={isBusy}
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

        <div className={styles.fieldGroup}>
          <P12B className={styles.groupLabel}>Principal Information</P12B>

          <div className={styles.twoCol}>
            <Input
              label="Principal Full Name"
              placeholder="Full name"
              required
              disabled={isBusy}
              error={errors.applicant_name?.message}
              {...register("applicant_name", {
                required: "Principal full name is required.",
                maxLength: {
                  value: 255,
                  message: "Principal name cannot exceed 255 characters.",
                },
                validate: (v) =>
                  v.trim().length > 0 || "Principal name cannot be blank.",
              })}
            />

            <Input
              label="Principal Phone Number"
              type="tel"
              placeholder="+2348000000000"
              required
              disabled={isBusy}
              error={errors.applicant_phone?.message}
              {...register("applicant_phone", {
                required: "Principal phone number is required.",
                maxLength: {
                  value: 30,
                  message: "Phone number cannot exceed 30 characters.",
                },
                validate: (v) =>
                  v.trim().length > 0 || "Principal phone cannot be blank.",
              })}
            />
          </div>
        </div>

        <div className={styles.submitWrap}>
          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isBusy || !isStage1Complete || !isStage2Complete}
            isLoading={isSubmitting}
            loadingText="Submitting Application..."
          >
            Submit School Application
          </Button>
        </div>
      </section>
    )
  }
    </form>
  );
}

export default ApplicationForm;
