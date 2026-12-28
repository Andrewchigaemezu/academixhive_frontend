import { Outlet } from "react-router-dom";
import PublicFooter from "../components/Public/PublicFooter";
import PublicNavbar from "../components/Public/PublicNavbar";
import styles from "./PublicLayout.module.css";

function PublicLayout() {
  return (
    <div className={styles.publicShell}>
      <PublicNavbar />
      <main id="main-content" className={styles.publicMain}>
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}

export default PublicLayout;
