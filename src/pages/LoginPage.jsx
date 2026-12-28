import { redirect } from "react-router-dom";
import store from "../app/store";
import Login from "../components/Login/Login";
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

export default function LoginPage() {
  return <Login />;
}
