import { Suspense } from "react";
import { FileText, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";

async function CurrentUser() {
  const user = await requireUser();
  return <span className="text-sm text-muted-foreground">{user.name ?? user.email}</span>;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-2 font-semibold">
          <FileText className="size-5" /> Devis &amp; QR-factures
        </div>
        <div className="flex items-center gap-3">
          <Suspense fallback={null}>
            <CurrentUser />
          </Suspense>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm">
              <LogOut /> Déconnexion
            </Button>
          </form>
        </div>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
