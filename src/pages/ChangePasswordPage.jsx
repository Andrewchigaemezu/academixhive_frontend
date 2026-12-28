import { redirect } from "react-router-dom";
import store from "../app/store";
import ChangePassword from "../components/ChangePassword/ChangePassword";
import { ensureAuthInitialized } from "../features/auth/authThunks";

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request } = {}) {
  const user = await store.dispatch(
    ensureAuthInitialized({ signal: request?.signal })
  );

  if (!user) {
    return redirect("/login");
  }

  return { user };
}

export default function ChangePasswordPage() {
  return <ChangePassword />;
}
