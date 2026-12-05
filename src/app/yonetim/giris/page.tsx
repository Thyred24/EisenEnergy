import { redirect } from "next/navigation";
import { LoginView } from "@/features/admin/AdminViews";
import { CircuitBackground } from "@/components/CircuitBackground";
import { getAdmin } from "@/lib/auth/server";
import { DEV_ADMIN, adminUsersConfigured } from "@/lib/auth/users";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/yonetim");
  const devHint = process.env.NODE_ENV !== "production" && !adminUsersConfigured() ? DEV_ADMIN : null;
  return (
    <>
      <CircuitBackground />
      <div style={{ position: "relative", zIndex: 1 }}><LoginView devHint={devHint} /></div>
    </>
  );
}
