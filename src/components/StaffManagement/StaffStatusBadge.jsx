import { formatStaffRoleLabel } from "../../api/staffApi";
import P12B from "../../utilities/P12";
import styles from "./StaffStatusBadge.module.css";

export function StaffStatusBadge({ isActive = true }) {
  const active = isActive !== false;
  return (
    <span
      className={`${styles.badge} ${
        active ? styles.statusActive : styles.statusInactive
      }`}
    >
      <P12B className={styles.badgeText}>{active ? "Active" : "Inactive"}</P12B>
    </span>
  );
}

export function StaffRoleBadge({ role }) {
  const normalized = typeof role === "string" ? role.trim().toUpperCase() : "";
  const variantClass =
    normalized === "PRINCIPAL"
      ? styles.rolePrincipal
      : normalized === "ICT_ADMIN"
        ? styles.roleIctAdmin
        : styles.roleTeacher;

  return (
    <span className={`${styles.badge} ${variantClass}`}>
      <P12B className={styles.badgeText}>{formatStaffRoleLabel(normalized)}</P12B>
    </span>
  );
}

export default StaffStatusBadge;
