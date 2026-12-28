import { redirect, useLoaderData } from "react-router-dom";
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

  const url = new URL(request.url);
  return {
    initialEmail: url.searchParams.get("email") || "",
    initialCode: url.searchParams.get("code") || "",
  };
}

export default function ResetPasswordPage() {
  const { initialEmail, initialCode } = useLoaderData();

  return (
    <ResetPassword
      initialEmail={initialEmail}
      initialCode={initialCode}
    />
  );
}
