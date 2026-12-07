import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Un utilisateur déjà connecté est renvoyé vers le tableau de bord. */
async function RedirectIfAuthenticated() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>
      {children}
    </main>
  );
}
