import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAppBranding } from "@/lib/app-branding";
import { auth } from "@/lib/auth";
import { defaultHomeForRole } from "@/lib/role-home";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  // User yang sesinya masih sah tidak perlu melihat form login. Dicek di sini
  // (bukan di proxy) karena hanya `auth()` penuh yang mencocokkan sesi ke
  // database — lihat catatan di `src/proxy.ts`.
  const session = await auth();
  if (session?.user?.id) {
    redirect(defaultHomeForRole(session.user.role));
  }

  const branding = await getAppBranding();

  return (
    <Suspense fallback={null}>
      <LoginForm
        branding={{
          appName: branding.appName,
          navTitle: branding.navTitle,
          navSubtitle: branding.navSubtitle,
          logoImagePath: branding.logoImagePath,
        }}
      />
    </Suspense>
  );
}
