import { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useLoaderData, useNavigate, useRevalidator } from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  findEligibleFormAssignmentById,
  registerStudent,
  resolveStudentAuthContext,
} from "../api/studentsApi";
import { getMyTeachingAssignments } from "../api/teacherAssignmentsApi";
import store from "../app/store";
import FormError from "../components/shared/FormError";
import StudentForm from "../components/StudentManagement/StudentForm";
import StudentRegistrationConfirmation from "../components/StudentManagement/StudentRegistrationConfirmation";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";
import { H2B } from "../utilities/H2";
import P12, { P12B } from "../utilities/P12";
import P14 from "../utilities/P14";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request, params }) {
  try {
    const user = await store.dispatch(
      ensureAuthInitialized({ signal: request.signal })
    );

    if (!user) {
      return {
        isTeacher: false,
        assignment: null,
        assignmentError: "",
      };
    }

    const state = store.getState();
    const roles = selectUserRoles(state);
    const isAdmin =
      roles.includes("SUPER_ADMIN") ||
      roles.includes("PRINCIPAL") ||
      roles.includes("ICT_ADMIN");
    const isTeacher = !isAdmin && roles.includes("TEACHER");

    if (!isTeacher) {
      return {
        isTeacher: false,
        assignment: null,
        assignmentError: "",
      };
    }

    const myData = await getMyTeachingAssignments({ signal: request.signal });
    const assignment = findEligibleFormAssignmentById(
      myData?.form_teacher_assignments,
      params.assignmentId
    );

    if (!assignment) {
      return {
        isTeacher: true,
        assignment: null,
        assignmentError:
          "This Form Teacher assignment was not found, belongs to another account, or is no longer active.",
      };
    }

    return {
      isTeacher: true,
      assignment,
      assignmentError: "",
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isCanceled) {
      return {
        isTeacher: true,
        assignment: null,
        assignmentError: "",
      };
    }

    return {
      isTeacher: true,
      assignment: null,
      assignmentError:
        normalized.message ||
        "Unable to verify your Form Teacher assignment.",
    };
  }
}

export default function FormTeacherRegisterStudentPage() {
  const loaderData = useLoaderData() || {};
  const navigate = useNavigate();
  const revalidator = useRevalidator();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const assignment = loaderData.assignment || null;
  const authContext = resolveStudentAuthContext(
    user,
    roles,
    permissions,
    activeSchool,
    assignment ? [assignment] : []
  );

  const isTeacher =
    typeof loaderData.isTeacher === "boolean"
      ? loaderData.isTeacher
      : authContext.isTeacherOnly;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [formResetKey, setFormResetKey] = useState(0);
  const [confirmationState, setConfirmationState] = useState({
    assignmentId: null,
    student: null,
    placement: null,
  });

  const regNumberInputRef = useRef(null);

  const lockedPlacement = assignment
    ? {
        academicSessionId: assignment.academic_session_id,
        academicTermId: assignment.academic_term_id,
        schoolClassId: assignment.school_class_id,
        sessionLabel: assignment.session_name,
        termLabel: assignment.term_name,
        classLabel: assignment.class_name,
      }
    : null;

  const classDetailsUrl = assignment
    ? `/dashboard/my-classes/${assignment.assignment_id}`
    : "/dashboard/my-classes";

  async function handleSubmitRegistration(values) {
    if (isSubmitting || !assignment) {
      return;
    }

    setIsSubmitting(true);
    setApiError("");

    const placementSummary = {
      sessionLabel: assignment.session_name,
      termLabel: assignment.term_name,
      classLabel: assignment.class_name,
    };

    try {
      const created = await registerStudent({
        ...values,
        academic_session_id: assignment.academic_session_id,
        academic_term_id: assignment.academic_term_id,
        school_class_id: assignment.school_class_id,
      });

      setConfirmationState({
        assignmentId: assignment.assignment_id,
        student: created,
        placement: placementSummary,
      });
      setFormResetKey((prev) => prev + 1);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setApiError(
        normalized.message ||
          "Unable to register student. Please review your inputs."
      );
      if (normalized.status === 403) {
        revalidator.revalidate();
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRegisterAnother() {
    const inputEl = regNumberInputRef.current;
    if (inputEl && typeof inputEl.focus === "function") {
      try {
        inputEl.focus({ preventScroll: true });
      } catch {
        inputEl.focus();
      }
    }
  }

  function handleDismissConfirmation() {
    setConfirmationState({
      assignmentId: null,
      student: null,
      placement: null,
    });
  }

  const visibleConfirmation =
    assignment &&
    confirmationState.student &&
    Number(confirmationState.assignmentId) === Number(assignment.assignment_id)
      ? confirmationState
      : null;

  const schoolName =
    user?.school?.name ||
    (user?.school_id ? `School #${user.school_id}` : "Assigned School");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <header
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          padding: "2rem 2.2rem",
          borderRadius: "1.4rem",
          border: "1px solid var(--border)",
          backgroundColor: "var(--surface)",
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <div>
          <Link
            to={assignment ? classDetailsUrl : "/dashboard/my-classes"}
            style={{
              textDecoration: "none",
              color: "var(--primary)",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <P12B>
              ←{" "}
              {assignment
                ? `Back to ${assignment.class_name}`
                : "Back to My Classes"}
            </P12B>
          </Link>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.7rem" }}>
          <span
            style={{
              padding: "0.3rem 0.95rem",
              borderRadius: "999px",
              backgroundColor: "var(--primary)",
              color: "var(--text-inverse)",
            }}
          >
            <P12B style={{ color: "inherit", margin: 0 }}>
              Class Student Registration
            </P12B>
          </span>
          {schoolName && (
            <span
              style={{
                padding: "0.3rem 0.95rem",
                borderRadius: "999px",
                backgroundColor: "var(--supporting-lighter)",
                color: "var(--supporting-dark)",
              }}
            >
              <P12 style={{ color: "inherit", margin: 0 }}>{schoolName}</P12>
            </span>
          )}
        </div>

        <H2B style={{ fontSize: "2.4rem", color: "var(--tertiary)", margin: 0 }}>
          {assignment
            ? `Register Student into ${assignment.class_name}`
            : "Register Student"}
        </H2B>

        <P14 style={{ color: "var(--text-secondary)", margin: 0 }}>
          {assignment
            ? `Academic placement is fixed to ${assignment.session_name} • ${assignment.term_name} • ${assignment.class_name}.`
            : "Students can only be registered within an active Form Teacher class assignment."}
        </P14>
      </header>

      {!isTeacher ? (
        <FormError
          variant="error"
          title="Teacher role required"
          message="This registration route is reserved for teachers holding an active Form Teacher assignment."
        />
      ) : loaderData.assignmentError || !assignment ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
          <FormError
            variant="error"
            title="Form Teacher class assignment unavailable"
            message={
              loaderData.assignmentError ||
              "No active Form Teacher assignment matches this URL."
            }
          />
          <div>
            <Link to="/dashboard/my-classes" style={{ color: "var(--primary)" }}>
              <P12B>← Return to My Classes</P12B>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {visibleConfirmation && (
            <StudentRegistrationConfirmation
              student={visibleConfirmation.student}
              placement={visibleConfirmation.placement}
              canViewStudents={authContext.canViewStudents}
              studentProfileUrl={`/dashboard/students/${visibleConfirmation.student.id}?assignmentId=${assignment.assignment_id}`}
              backToClassUrl={classDetailsUrl}
              backToClassLabel="Back to Class Details"
              onRegisterAnother={handleRegisterAnother}
              onDismiss={handleDismissConfirmation}
            />
          )}

          <StudentForm
            key={`${assignment.assignment_id}:${formResetKey}`}
            mode="create"
            lockedPlacement={lockedPlacement}
            isSubmitting={isSubmitting}
            apiError={apiError}
            registrationNumberInputRef={regNumberInputRef}
            onSubmit={handleSubmitRegistration}
            onCancel={() => navigate(classDetailsUrl)}
          />
        </>
      )}
    </div>
  );
}
