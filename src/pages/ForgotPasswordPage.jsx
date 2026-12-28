import { redirect } from "react-router-dom";
import store from "../app/store";
import ForgotPassword from "../components/ForgotPassword/ForgotPassword";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request } = {}) {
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

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
