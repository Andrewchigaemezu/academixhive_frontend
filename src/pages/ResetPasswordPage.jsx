import { redirect, useLocation } from "react-router-dom";
import store from "../app/store";
import ResetPassword from "../components/ResetPassword/ResetPassword";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  const user = await store.dispatch(
    ensureAuthInitialized({ signal: request?.signal })
  );

  if (user) {
    if (user.must_change_password) {
      return redirect("/change-password");
    }
    return redirect("/dashboard");
  }

  return null;
}

export default function ResetPasswordPage() {
  const location = useLocation();
  const navState =
    location.state && typeof location.state === "object" ? location.state : null;
  const initialEmail =
    typeof navState?.email === "string" ? navState.email : "";
  const noticeMessage =
    typeof navState?.noticeMessage === "string" ? navState.noticeMessage : "";

  return (
    <ResetPassword
      initialEmail={initialEmail}
      noticeMessage={noticeMessage}
    />
  );
}
