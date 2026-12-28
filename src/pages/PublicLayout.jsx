import { Outlet } from "react-router-dom";
import styles from "./PublicLayout.module.css";

function PublicLayout() {
  return (
    <div className={styles.publicShell}>
      <main className={styles.publicMain}>
        <Outlet />
      </main>
    </div>
  );
}

export default PublicLayout;
