import { Link } from "react-router-dom";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import FormError from "../shared/FormError";
import StaffForm from "./StaffForm";
import StaffWorkspaceHeader from "./StaffWorkspaceHeader";
import {
  formatStaffRoleLabel,
  getAllowedProvisionRoles,
} from "../../api/staffApi";
import styles from "./AddStaff.module.css";

function AddStaff({
  authContext,
  isSubmitting = false,
  apiError = "",
  onCreateStaff,
  onCancel,
}) {
  const allowedRoles = getAllowedProvisionRoles(authContext);
  const hasCreateAccess =
    Boolean(authContext?.canCreateStaff) && allowedRoles.length > 0;

  return (
    <StaffWorkspaceHeader
      authContext={authContext}
      title="Provision New Staff Account"
      description="Create an authorized staff account for the selected school within your role provisioning matrix."
      backLink={{ to: "/dashboard/staff", label: "Back to Staff Directory" }}
    >
      {!hasCreateAccess ? (
        <div className={styles.deniedBox}>
          <FormError
            variant="error"
            title="Staff provisioning permission required"
            message="Your account does not hold create_users permission or an authorized role to provision new staff accounts."
          />
          <div>
            <Link to="/dashboard/staff" className={styles.backFallbackLink}>
              <P12B className={styles.backFallbackText}>
                Return to Staff Directory
              </P12B>
            </Link>
          </div>
        </div>
      ) : (
        <section className={styles.formCard} aria-label="Provision staff form">
          <div className={styles.contextStrip}>
            <div className={styles.contextBlock}>
              <P12B className={styles.contextLabel}>Target School</P12B>
              <P14B className={styles.contextValue}>
                {authContext?.targetSchool?.name || "My School"}
              </P14B>
            </div>
            <div className={styles.contextBlock}>
              <P12B className={styles.contextLabel}>Permitted Roles</P12B>
              <P12 className={styles.contextMeta}>
                {allowedRoles.map(formatStaffRoleLabel).join(", ")}
              </P12>
            </div>
          </div>

          <div className={styles.sectionIntro}>
            <H4B className={styles.sectionTitle}>Staff Account Details</H4B>
            <P14 className={styles.sectionBody}>
              Accounts are created active immediately within the school above. Role
              reassignment is not supported after creation.
            </P14>
          </div>

          <StaffForm
            mode="create"
            allowedRoles={allowedRoles}
            isSubmitting={isSubmitting}
            apiError={apiError}
            onSubmit={onCreateStaff}
            onCancel={onCancel}
          />
        </section>
      )}
    </StaffWorkspaceHeader>
  );
}

export default AddStaff;
